const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api";

export async function sendQuery(query: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/query`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query }),
  });
  
  if (!response.ok) {
    throw new Error(`Query API error: ${response.statusText}`);
  }
  
  return response.json();
}

export async function submitFeedback(queryId: number, isHelpful: boolean, comment?: string): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/feedback`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query_id: queryId,
      is_helpful: isHelpful,
      comment: comment || ""
    }),
  });
  
  if (!response.ok) {
    throw new Error(`Feedback API error: ${response.statusText}`);
  }
  
  return response.json();
}

export async function getAnalytics(): Promise<any> {
  const response = await fetch(`${API_BASE_URL}/analytics`);
  
  if (!response.ok) {
    throw new Error(`Analytics API error: ${response.statusText}`);
  }
  
  return response.json();
}
