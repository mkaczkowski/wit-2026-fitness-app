import { QueryClient } from '@tanstack/react-query';

// Single app-wide QueryClient. Mounted once via QueryClientProvider in the root layout.
export const queryClient = new QueryClient();
