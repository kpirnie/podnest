// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"context"
	"crypto"
	"crypto/ecdsa"
	"crypto/elliptic"
	"crypto/rand"
	"crypto/rsa"
	"crypto/x509"
	"encoding/pem"
	"errors"
	"fmt"
	"os"

	"golang.org/x/crypto/acme"
)

const acmeAccountKeyName = "acme_account+key"
const acmePendingAccountKeyName = "acme_account+key-pending"

func (m *acmeManager) acmeClient(ctx context.Context) (*acme.Client, error) {
	m.clientMu.Lock()
	defer m.clientMu.Unlock()

	if err := ctx.Err(); err != nil {
		return nil, err
	}
	if m.client != nil {
		return m.client, nil
	}

	key, err := m.accountKey()
	if err != nil {
		return nil, err
	}

	client := &acme.Client{Key: key, DirectoryURL: acme.LetsEncryptURL}
	if legacy, ok := key.(*ecdsa.PrivateKey); ok && legacy.Curve == elliptic.P256() {
		if err := m.upgradeACMEAccountKey(ctx, client); err != nil {
			return nil, fmt.Errorf("upgrade ACME account key: %w", err)
		}
	} else if _, err := client.Register(ctx, &acme.Account{}, acme.AcceptTOS); err != nil && !errors.Is(err, acme.ErrAccountAlreadyExists) {
		return nil, fmt.Errorf("register ACME account: %w", err)
	}

	m.client = client
	return client, nil
}

func (m *acmeManager) accountKey() (crypto.Signer, error) {
	data, err := m.cacheGet(acmeAccountKeyName)
	if errors.Is(err, os.ErrNotExist) {
		data, err = m.cacheGet("acme_account.key")
	}
	if err == nil {
		return decodeACMEAccountKey(data)
	}
	if !errors.Is(err, os.ErrNotExist) {
		return nil, fmt.Errorf("load ACME account key: %w", err)
	}

	key, err := ecdsa.GenerateKey(elliptic.P384(), rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("generate ACME account key: %w", err)
	}
	block, err := encodeACMEPrivateKey(key)
	if err != nil {
		return nil, fmt.Errorf("encode ACME account key: %w", err)
	}
	if err := m.saveACMEAccountKey(acmeAccountKeyName, block); err != nil {
		return nil, fmt.Errorf("save ACME account key: %w", err)
	}

	return key, nil
}

// upgradeACMEAccountKey runs under clientMu before any order can use the client.
func (m *acmeManager) upgradeACMEAccountKey(ctx context.Context, client *acme.Client) error {
	data, err := m.cacheGet(acmePendingAccountKeyName)
	var candidate *pem.Block
	var accountURI string
	switch {
	case err == nil:
		candidate, _ = pem.Decode(data)
		if candidate == nil {
			return errors.New("invalid pending ACME account key")
		}
		accountURI = candidate.Headers["Account"]
		if accountURI == "" {
			return errors.New("pending ACME account key is missing its account URI")
		}
	case errors.Is(err, os.ErrNotExist):
		account, err := client.GetReg(ctx, "")
		if errors.Is(err, acme.ErrNoAccount) {
			// An installation interrupted before registration can still have a
			// persisted P-256 key. Establish its account before staging rollover.
			_, err = client.Register(ctx, &acme.Account{}, acme.AcceptTOS)
			if err != nil && !errors.Is(err, acme.ErrAccountAlreadyExists) {
				return err
			}
			account, err = client.GetReg(ctx, "")
		}
		if err != nil {
			return err
		}
		accountURI = account.URI
		if accountURI == "" {
			return errors.New("ACME registration is missing its account URI")
		}
		key, err := ecdsa.GenerateKey(elliptic.P384(), rand.Reader)
		if err != nil {
			return err
		}
		candidate, err = encodeACMEPrivateKey(key)
		if err != nil {
			return err
		}
		candidate.Headers = map[string]string{"Account": accountURI}
		if err := m.saveACMEAccountKey(acmePendingAccountKeyName, candidate); err != nil {
			return err
		}
	default:
		return err
	}

	key, err := x509.ParseECPrivateKey(candidate.Bytes)
	if err != nil || key.Curve != elliptic.P384() {
		return errors.New("invalid pending P-384 ACME account key")
	}

	// An earlier request may have succeeded even if its response or the
	// canonical key write was lost. Resolve the candidate without registering it.
	probe := &acme.Client{Key: key, DirectoryURL: client.DirectoryURL}
	account, err := probe.GetReg(ctx, "")
	switch {
	case err == nil:
		if account.URI != accountURI {
			return errors.New("pending ACME account key belongs to a different account")
		}
		client.Key = key
		client.KID = acme.KeyID(accountURI)
	case errors.Is(err, acme.ErrNoAccount):
		account, err := client.GetReg(ctx, "")
		if err != nil {
			return err
		}
		if account.URI != accountURI {
			return errors.New("active ACME account does not match the pending rotation")
		}
		client.KID = acme.KeyID(accountURI)
		if err := client.AccountKeyRollover(ctx, key); err != nil {
			return err
		}
	default:
		return err
	}

	// Keep the pending key until the canonical replacement is durable.
	candidate.Headers = nil
	if err := m.saveACMEAccountKey(acmeAccountKeyName, candidate); err != nil {
		return err
	}
	_ = m.cacheDelete(acmePendingAccountKeyName)
	return nil
}

func (m *acmeManager) saveACMEAccountKey(name string, block *pem.Block) error {
	return writeCertFile(m.cacheDir, name, pem.EncodeToMemory(block), true)
}

func decodeACMEAccountKey(data []byte) (crypto.Signer, error) {
	block, _ := pem.Decode(data)
	if block == nil {
		return nil, errors.New("invalid ACME account key PEM")
	}

	var key crypto.PrivateKey
	var err error
	switch block.Type {
	case "EC PRIVATE KEY":
		key, err = x509.ParseECPrivateKey(block.Bytes)
	case "RSA PRIVATE KEY":
		key, err = x509.ParsePKCS1PrivateKey(block.Bytes)
	case "PRIVATE KEY":
		key, err = x509.ParsePKCS8PrivateKey(block.Bytes)
	default:
		return nil, errors.New("unsupported ACME account key PEM type")
	}
	if err != nil {
		return nil, fmt.Errorf("parse ACME account key: %w", err)
	}

	switch key := key.(type) {
	case *ecdsa.PrivateKey:
		return key, nil
	case *rsa.PrivateKey:
		return key, nil
	default:
		return nil, fmt.Errorf("unsupported ACME account key type %T", key)
	}
}
