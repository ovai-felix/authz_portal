package shadow

import "testing"

func TestBoolToDecision(t *testing.T) {
	if boolToDecision(true) != "allow" {
		t.Error("expected 'allow' for true")
	}
	if boolToDecision(false) != "deny" {
		t.Error("expected 'deny' for false")
	}
}
