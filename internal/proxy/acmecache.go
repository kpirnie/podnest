// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package proxy

import (
	"bytes"
	"crypto"
	"crypto/ecdsa"
	"crypto/rsa"
	"crypto/tls"
	"crypto/x509"
	"encoding/pem"
	"errors"
	"fmt"
	"os"
	"path/filepath"
)

func (m *acmeManager) cacheGet(name string) ([]byte, error) {
	return os.ReadFile(filepath.Join(m.cacheDir, name))
}

func (m *acmeManager) cachePut(name string, data []byte) error {
	return writeAtomicCertFile(m.cacheDir, name, data)
}

func writeAtomicCertFile(dir, name string, data []byte) error {
	return writeCertFile(dir, name, data, false)
}

func writeCertFile(dir, name string, data []byte, durable bool) error {
	if err := os.MkdirAll(dir, 0700); err != nil {
		return err
	}

	file, err := os.CreateTemp(dir, ".cert-*")
	if err != nil {
		return err
	}
	defer os.Remove(file.Name())

	_, writeErr := file.Write(data)
	if writeErr == nil && durable {
		writeErr = file.Sync()
	}
	closeErr := file.Close()
	if err := errors.Join(writeErr, closeErr); err != nil {
		return err
	}

	if err := os.Rename(file.Name(), filepath.Join(dir, name)); err != nil || !durable {
		return err
	}
	directory, err := os.Open(dir)
	if err != nil {
		return err
	}
	return errors.Join(directory.Sync(), directory.Close())
}

func (m *acmeManager) cacheDelete(name string) error {
	err := os.Remove(filepath.Join(m.cacheDir, name))
	if errors.Is(err, os.ErrNotExist) {
		return nil
	}
	return err
}

func encodeACMEPrivateKey(key crypto.PrivateKey) (*pem.Block, error) {
	switch key := key.(type) {
	case *ecdsa.PrivateKey:
		der, err := x509.MarshalECPrivateKey(key)
		if err != nil {
			return nil, err
		}
		return &pem.Block{Type: "EC PRIVATE KEY", Bytes: der}, nil
	case *rsa.PrivateKey:
		return &pem.Block{Type: "RSA PRIVATE KEY", Bytes: x509.MarshalPKCS1PrivateKey(key)}, nil
	default:
		return nil, fmt.Errorf("unsupported ACME private key type %T", key)
	}
}

func encodeACMECertificate(cert *tls.Certificate) ([]byte, error) {
	key, err := encodeACMEPrivateKey(cert.PrivateKey)
	if err != nil {
		return nil, err
	}

	var data bytes.Buffer
	if err := pem.Encode(&data, key); err != nil {
		return nil, err
	}
	for _, der := range cert.Certificate {
		if err := pem.Encode(&data, &pem.Block{Type: "CERTIFICATE", Bytes: der}); err != nil {
			return nil, err
		}
	}
	return data.Bytes(), nil
}

func decodeACMECertificate(data []byte) (tls.Certificate, error) {
	return tls.X509KeyPair(data, data)
}

// loadCachedCertificate returns a usable legacy certificate with stale set.
func (m *acmeManager) loadCachedCertificate(key acmeCertKey) (cert *tls.Certificate, stale bool, err error) {
	data, err := m.cacheGet(key.cacheName())
	if errors.Is(err, os.ErrNotExist) {
		return nil, false, nil
	}
	if err != nil {
		return nil, false, fmt.Errorf("read cached ACME certificate: %w", err)
	}

	cached, err := decodeACMECertificate(data)
	if err != nil {
		return nil, false, fmt.Errorf("decode cached ACME certificate: %w", err)
	}
	err = validateACMECertificate(&cached, key)
	if errors.Is(err, errStaleACMEKey) {
		return &cached, true, nil
	}
	if err != nil {
		return nil, false, fmt.Errorf("validate cached ACME certificate: %w", err)
	}
	return &cached, false, nil
}
