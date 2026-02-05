package abac

import (
	"encoding/json"
	"fmt"
	"regexp"
	"strconv"
	"strings"
)

// Condition represents a single ABAC condition that must be satisfied.
type Condition struct {
	ID              string          `json:"id"`
	PolicyID        string          `json:"policy_id"`
	AttributeSource string          `json:"attribute_source"` // subject, resource, environment, context
	AttributeKey    string          `json:"attribute_key"`
	Operator        string          `json:"operator"`
	Value           json.RawMessage `json:"value"`
}

// Evaluate checks whether the given attributes satisfy this condition.
// The attributes map is keyed as "source.key" (e.g. "subject.department").
func (c *Condition) Evaluate(attributes map[string]string) bool {
	lookupKey := c.AttributeSource + "." + c.AttributeKey
	attrVal, exists := attributes[lookupKey]

	switch c.Operator {
	case "exists":
		return exists

	case "eq":
		expected, err := c.stringValue()
		if err != nil {
			return false
		}
		return attrVal == expected

	case "neq":
		expected, err := c.stringValue()
		if err != nil {
			return false
		}
		return attrVal != expected

	case "in":
		list, err := c.stringListValue()
		if err != nil {
			return false
		}
		for _, v := range list {
			if attrVal == v {
				return true
			}
		}
		return false

	case "not_in":
		list, err := c.stringListValue()
		if err != nil {
			return false
		}
		for _, v := range list {
			if attrVal == v {
				return false
			}
		}
		return true

	case "gt":
		return compareNumeric(attrVal, c.Value, func(a, b float64) bool { return a > b })

	case "gte":
		return compareNumeric(attrVal, c.Value, func(a, b float64) bool { return a >= b })

	case "lt":
		return compareNumeric(attrVal, c.Value, func(a, b float64) bool { return a < b })

	case "lte":
		return compareNumeric(attrVal, c.Value, func(a, b float64) bool { return a <= b })

	case "contains":
		expected, err := c.stringValue()
		if err != nil {
			return false
		}
		return strings.Contains(attrVal, expected)

	case "starts_with":
		expected, err := c.stringValue()
		if err != nil {
			return false
		}
		return strings.HasPrefix(attrVal, expected)

	case "regex":
		pattern, err := c.stringValue()
		if err != nil {
			return false
		}
		matched, err := regexp.MatchString(pattern, attrVal)
		if err != nil {
			return false
		}
		return matched

	default:
		return false
	}
}

func (c *Condition) stringValue() (string, error) {
	var s string
	if err := json.Unmarshal(c.Value, &s); err != nil {
		return "", fmt.Errorf("condition value not a string: %w", err)
	}
	return s, nil
}

func (c *Condition) stringListValue() ([]string, error) {
	var list []string
	if err := json.Unmarshal(c.Value, &list); err != nil {
		return nil, fmt.Errorf("condition value not a string list: %w", err)
	}
	return list, nil
}

func compareNumeric(attrVal string, condValue json.RawMessage, cmp func(float64, float64) bool) bool {
	a, err := strconv.ParseFloat(attrVal, 64)
	if err != nil {
		return false
	}
	var b float64
	if err := json.Unmarshal(condValue, &b); err != nil {
		return false
	}
	return cmp(a, b)
}
