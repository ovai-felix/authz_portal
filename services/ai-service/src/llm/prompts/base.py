from __future__ import annotations


class PromptTemplate:
    """Simple prompt template with {variable} substitution."""

    def __init__(self, template: str) -> None:
        self.template = template

    def render(self, **kwargs: str) -> str:
        result = self.template
        for key, value in kwargs.items():
            result = result.replace(f"{{{key}}}", str(value))
        return result
