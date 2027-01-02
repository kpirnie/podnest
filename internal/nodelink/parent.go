// PodNest - Self-hosted site management platform
// Copyright (c) 2026 Kevin Pirnie <iam@kevinpirnie.com>
// Licensed under the MIT License. See LICENSE file in the project root for full license text.

package nodelink

import (
	"crypto/ed25519"
	"crypto/mldsa"
	"database/sql"
	"encoding/base64"
	"strings"

	"podnest/internal/db"
)

// PublicKeyAlgorithm reports the algorithm of a valid stored link key.
func PublicKeyAlgorithm(s string) string {
	if encoded, ok := strings.CutPrefix(s, pqKeyPrefix); ok {
		if parsePQPublicKey(encoded) != nil {
			return "ML-DSA-65"
		}
		return ""
	}
	pub, err := decodeCanonical(base64.StdEncoding, s)
	if err == nil && len(pub) == ed25519.PublicKeySize {
		return "Ed25519"
	}
	return ""
}

// IsPQPublicKey reports whether the key is a valid ML-DSA-65 link key.
func IsPQPublicKey(s string) bool {
	return PublicKeyAlgorithm(s) == "ML-DSA-65"
}

func parsePQPublicKey(encoded string) *mldsa.PublicKey {
	raw, err := decodeCanonical(base64.StdEncoding, encoded)
	if err != nil || len(raw) != mldsa.MLDSA65PublicKeySize {
		return nil
	}
	pub, err := mldsa.NewPublicKey(mldsa.MLDSA65(), raw)
	if err != nil {
		return nil
	}
	return pub
}

func verifySignature(key string, payload, sig []byte) bool {
	if encoded, pq := strings.CutPrefix(key, pqKeyPrefix); pq {
		pub := parsePQPublicKey(encoded)
		return pub != nil && len(sig) == mldsa.MLDSA65SignatureSize && mldsa.Verify(pub, payload, sig, nil) == nil
	}
	pub, err := decodeCanonical(base64.StdEncoding, key)
	return err == nil && len(pub) == ed25519.PublicKeySize && len(sig) == ed25519.SignatureSize &&
		ed25519.Verify(ed25519.PublicKey(pub), payload, sig)
}

// DropParent removes this node's parent link and every user synced from it.
// Users go first and all-or-nothing, so a failure leaves the link in place
// rather than a parent link whose users have already been stripped.
func DropParent(database *sql.DB) error {
	if err := db.RemoveAllNodeUsers(database); err != nil {
		return err
	}
	return db.DeleteNodeParent(database)
}
