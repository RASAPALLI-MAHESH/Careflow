export async function api(path, { token, method = "GET", data, signal } = {}) {
  let response;
  try {
    response = await fetch("/api/" + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: data === undefined ? undefined : JSON.stringify(data),
      signal: signal || AbortSignal.timeout(10000),
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new Error(
      "Cannot reach CareFlow. Check the server connection and try again.",
    );
  }
  const body = await response.json();
  if (!response.ok) {
    const error = new Error(
      body.error || "The request could not be completed.",
    );
    error.status = response.status;
    throw error;
  }
  return body;
}
