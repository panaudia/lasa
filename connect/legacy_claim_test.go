package connect

import (
	"encoding/base64"
	"encoding/json"
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

// The grant rides the lasa claim. panaudia is its legacy name: a ticket
// carrying it verifies exactly as one carrying lasa, a ticket carrying
// both is refused, and Mint never writes it (lasa-core.md §4.3).
func TestTicketLegacyClaimName(t *testing.T) {
	pub, priv := testKeys(t)
	now := time.Now().Unix()
	sign := func(c jwt.MapClaims) string {
		raw, err := jwt.NewWithClaims(jwt.SigningMethodEdDSA, c).SignedString(priv)
		if err != nil {
			t.Fatal(err)
		}
		return raw
	}
	grant := map[string]any{"client_id": "c1", "roles": []string{"presenter"}}

	for _, name := range []string{"lasa", "panaudia"} {
		tk, rej := verifier(pub).Verify(sign(jwt.MapClaims{"iss": "i", "iat": now, "aud": "space1", name: grant}))
		if rej != nil {
			t.Fatalf("%s: %v", name, rej)
		}
		if tk.ClientID != "c1" || len(tk.Roles) != 1 || tk.Roles[0] != "presenter" {
			t.Errorf("%s: decoded %+v", name, tk)
		}
	}

	both := sign(jwt.MapClaims{"iss": "i", "iat": now, "aud": "space1", "lasa": grant, "panaudia": grant})
	if _, rej := verifier(pub).Verify(both); rej == nil {
		t.Error("a ticket carrying both lasa and panaudia must be rejected")
	}

	minted, err := Mint(priv, MintClaims{Issuer: "i", SpaceID: "space1", ClientID: "c1", IssuedAt: time.Now()})
	if err != nil {
		t.Fatal(err)
	}
	payload, err := base64.RawURLEncoding.DecodeString(strings.Split(minted, ".")[1])
	if err != nil {
		t.Fatal(err)
	}
	var m map[string]json.RawMessage
	if err := json.Unmarshal(payload, &m); err != nil {
		t.Fatal(err)
	}
	if _, ok := m["lasa"]; !ok {
		t.Error("Mint must write the lasa claim")
	}
	if _, ok := m["panaudia"]; ok {
		t.Error("Mint must not write the legacy panaudia claim")
	}
}

// A claims file under the legacy name still parses, both names together
// are refused, and FormatClaims writes lasa.
func TestClaimsFileLegacyName(t *testing.T) {
	legacy := strings.Replace(goodClaims, `"lasa"`, `"panaudia"`, 1)
	c, err := ParseClaims([]byte(legacy))
	if err != nil {
		t.Fatal(err)
	}
	if c.ClientID != "client-1" {
		t.Fatalf("decoded %+v", c)
	}
	out, err := FormatClaims(c)
	if err != nil {
		t.Fatal(err)
	}
	if !strings.Contains(string(out), `"lasa"`) || strings.Contains(string(out), `"panaudia"`) {
		t.Errorf("FormatClaims must write lasa only:\n%s", out)
	}
	both := `{"iss":"t","aud":"space-1","lasa":{"client_id":"c"},"panaudia":{"client_id":"c"}}`
	if _, err := ParseClaims([]byte(both)); err == nil {
		t.Error("a claims file carrying both names must be rejected")
	}
}
