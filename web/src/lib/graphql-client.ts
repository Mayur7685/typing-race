// GraphQL client for Linera Typing Race application

// Get environment variables
const APPLICATION_ID = import.meta.env.VITE_APPLICATION_ID;
const CHAIN_ID = import.meta.env.VITE_CHAIN_ID;
const NODE_SERVICE_URL = import.meta.env.VITE_NODE_SERVICE_URL || 'http://localhost:8080';

// Construct the GraphQL endpoint URL
const GRAPHQL_ENDPOINT = `${NODE_SERVICE_URL}/chains/${CHAIN_ID}/applications/${APPLICATION_ID}`;

// Custom GraphQL client that handles Linera's non-standard mutation response format
export const graphqlClient = {
  async request(query: string, variables?: Record<string, any>): Promise<any> {
    const response = await fetch(GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables }),
    });

    const text = await response.text();
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${text}`);
    }

    try {
      const json = JSON.parse(text);

      // Handle Linera's mutation response format: {"data": "hash"}
      // Convert it to standard GraphQL format: {"data": {"mutationName": "hash"}}
      if (json.data && typeof json.data === 'string' && json.data.match(/^[0-9a-f]{64}$/)) {
        // Extract mutation name from the query
        const queryMatch = query.match(/mutation\s+\w*\s*(?:\([^)]*\))?\s*{\s*(\w+)/);
        if (queryMatch) {
          const mutationName = queryMatch[1];
          return {
            [mutationName]: json.data
          };
        }
        // If we can't extract the mutation name, return the hash directly
        return json.data;
      }

      // For queries and properly formatted responses, return the data field
      if (json.data) {
        return json.data;
      }

      // Handle errors
      if (json.errors) {
        throw new Error(json.errors[0]?.message || 'GraphQL error');
      }

      return json;
    } catch (e) {
      if (e instanceof SyntaxError) {
        throw new Error(`Invalid JSON response: ${text}`);
      }
      throw e;
    }
  }
};

// Helper function to handle GraphQL errors
export function handleGraphQLError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return 'An unknown error occurred';
}

// Export endpoint for debugging
export const getGraphQLEndpoint = () => GRAPHQL_ENDPOINT;
