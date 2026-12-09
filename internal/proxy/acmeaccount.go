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
	if _, err := client.Register(ctx, &acme.Account{}, acme.AcceptTOS); err != nil && !errors.Is(err, acme.ErrAccountAlreadyExists) {
		return nil, fmt.Errorf("register ACME account: %w", err)
	}

	m.client = client
	return client, nil
}

func (m *acmeManager) accountKey() (crypto.Signer, error) {
	const keyName = "acme_account+key"

	data, err := m.cacheGet(keyName)
	if errors.Is(err, os.ErrNotExist) {
		data, err = m.cacheGet("acme_account.key")
	}
	if err == nil {
		return decodeACMEAccountKey(data)
	}
	if !errors.Is(err, os.ErrNotExist) {
		return nil, fmt.Errorf("load ACME account key: %w", err)
	}

	key, err := ecdsa.GenerateKey(elliptic.P256(), rand.Reader)
	if err != nil {
		return nil, fmt.Errorf("generate ACME account key: %w", err)
	}
	block, err := encodeACMEPrivateKey(key)
	if err != nil {
		return nil, fmt.Errorf("encode ACME account key: %w", err)
	}
	if err := m.cachePut(keyName, pem.EncodeToMemory(block)); err != nil {
		return nil, fmt.Errorf("save ACME account key: %w", err)
	}

	return key, nil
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
