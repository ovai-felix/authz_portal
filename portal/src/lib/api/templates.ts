export interface Template {
  id: string;
  name: string;
  description: string;
  category: string;
  industry: string | null;
  compliance_frameworks: string[];
  usage_count: number;
  is_official: boolean;
  created_at: string;
}

export interface TemplateDetail extends Template {
  definition_yaml: string;
  scenarios: Record<string, unknown>[];
}

export async function fetchTemplates(opts?: { category?: string; search?: string }) {
  const params = new URLSearchParams();
  if (opts?.category) params.set("category", opts.category);
  if (opts?.search) params.set("search", opts.search);
  params.set("size", "50");
  const res = await fetch(`/api/authz/v2/templates?${params}`);
  if (!res.ok) throw new Error("Failed to fetch templates");
  return res.json();
}

export async function fetchTemplate(id: string): Promise<TemplateDetail> {
  const res = await fetch(`/api/authz/v2/templates/${id}`);
  if (!res.ok) throw new Error("Failed to fetch template");
  return res.json();
}

export async function useTemplate(id: string): Promise<{ definition_yaml: string; scenarios: Record<string, unknown>[] }> {
  const res = await fetch(`/api/authz/v2/templates/${id}/use`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ created_by: "00000000-0000-0000-0000-000000000000" }),
  });
  if (!res.ok) throw new Error("Failed to use template");
  return res.json();
}
