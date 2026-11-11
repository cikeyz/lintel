import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, Outlet, RouterProvider, useLocation, type RouteObject } from 'react-router';
import { ApiProblem, api, setSessionInvalidHandler } from './api/client';
import type { Role } from './api/types';
import { Loading, ToastHost, TooltipProvider } from './components/ui';
import { AccountPage } from './pages/Account';
import { BillDetailPage } from './pages/BillDetail';
import { BillsPage } from './pages/Bills';
import { DashboardPage } from './pages/Dashboard';
import { StayDetailPage, StaysPage } from './pages/Stays';
import { DepositPage } from './pages/Deposit';
import { InspectionDetailPage } from './pages/InspectionDetail';
import { InspectionsPage } from './pages/Inspections';
import { MaintenanceSchedulesPage, MaintenanceTasksPage } from './pages/Maintenance';
import { NotAllowedPage, NotFoundPage, RouteErrorPage } from './pages/Errors';
import { OccupancyPage } from './pages/Occupancy';
import { TenantPaymentsPage } from './pages/Payments';
import { PropertiesPage } from './pages/Properties';
import { ReceiptPrintPage, StatementPrintPage } from './pages/Print';
import { PropertyDetailPage } from './pages/PropertyDetail';
import { SignIn } from './pages/SignIn';
import { StatementDetailPage, StatementsPage } from './pages/Statements';
import { UnitDetailPage } from './pages/UnitDetail';
import { AppShell } from './shell/AppShell';
import { homeFor } from './shell/nav';
import { useSession } from './session/session';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // Problems are answers, not flaky transport: never retry a 4xx.
      retry: (count, error) => !(error instanceof ApiProblem && error.status >= 400 && error.status < 500) && count < 1,
    },
  },
});

/** Resolve the session once from GET /v1/auth/me (cookie + fresh CSRF token). */
function SessionGate({ children }: { children: ReactNode }) {
  const { status, signedIn, signedOut } = useSession();
  useEffect(() => {
    setSessionInvalidHandler(() => {
      queryClient.clear();
      signedOut();
    });
    if (status !== 'unknown') return;
    api.get('/v1/auth/me', 'Me').then(signedIn, () => signedOut());
  }, [status, signedIn, signedOut]);
  if (status === 'unknown') return <Loading label="Checking your session" />;
  return <>{children}</>;
}

/** A signed-in page: inside the app shell, or bare for the print views (the paper carries only the document). */
function RequireSession({ bare = false }: { bare?: boolean }) {
  const status = useSession(s => s.status);
  const location = useLocation();
  if (status !== 'signed-in') {
    const next = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/sign-in?next=${next}`} replace />;
  }
  return bare ? <Outlet /> : <AppShell />;
}

function RequireRole({ roles }: { roles: Role[] }) {
  const role = useSession(s => s.me?.user.role);
  if (!role || !roles.includes(role)) return <NotAllowedPage />;
  return <Outlet />;
}

function Home() {
  const role = useSession(s => s.me?.user.role);
  return <Navigate to={role ? homeFor(role) : '/sign-in'} replace />;
}

const STAFF: Role[] = ['admin', 'landlord'];

export const appRoutes: RouteObject[] = [
  { path: '/sign-in', element: <SignIn />, errorElement: <RouteErrorPage standalone /> },
  {
    element: <RequireSession bare />,
    errorElement: <RouteErrorPage standalone />,
    children: [
      {
        element: <RequireRole roles={STAFF} />,
        children: [
          { path: 'bills/:billNumber/print', element: <StatementPrintPage viewer="staff" /> },
          { path: 'bills/:billNumber/receipts/:reference', element: <ReceiptPrintPage /> },
        ],
      },
      {
        element: <RequireRole roles={['tenant']} />,
        children: [
          { path: 'statements/:billNumber/print', element: <StatementPrintPage viewer="tenant" /> },
          { path: 'payments/:billNumber/receipts/:reference', element: <ReceiptPrintPage viewer="tenant" /> },
        ],
      },
    ],
  },
  {
    element: <RequireSession />,
    errorElement: <RouteErrorPage standalone />,
    children: [
      {
        element: <Outlet />,
        errorElement: <RouteErrorPage />,
        children: [
          { index: true, element: <Home /> },
          { path: 'account', element: <AccountPage /> },
          {
            element: <RequireRole roles={STAFF} />,
            children: [
              { path: 'dashboard', element: <DashboardPage /> },
              { path: 'properties', element: <PropertiesPage /> },
              { path: 'properties/:propertyCode', element: <PropertyDetailPage /> },
              { path: 'units/:unitCode', element: <UnitDetailPage /> },
              { path: 'occupancy', element: <OccupancyPage /> },
              { path: 'bills', element: <BillsPage /> },
              { path: 'bills/:billNumber', element: <BillDetailPage /> },
              { path: 'stays', element: <StaysPage /> },
              { path: 'stays/:tenancyCode', element: <StayDetailPage /> },
              { path: 'stays/:tenancyCode/deposit', element: <DepositPage /> },
              { path: 'inspections', element: <InspectionsPage /> },
              { path: 'inspections/:inspectionCode', element: <InspectionDetailPage /> },
              { path: 'maintenance', element: <MaintenanceTasksPage /> },
              { path: 'maintenance/schedules', element: <MaintenanceSchedulesPage /> },
            ],
          },
          {
            element: <RequireRole roles={['tenant']} />,
            children: [
              { path: 'statements', element: <StatementsPage /> },
              { path: 'statements/:billNumber', element: <StatementDetailPage /> },
              { path: 'payments', element: <TenantPaymentsPage /> },
            ],
          },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
];

const router = createBrowserRouter(appRoutes);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ToastHost>
          <SessionGate>
            <RouterProvider router={router} />
          </SessionGate>
        </ToastHost>
      </TooltipProvider>
    </QueryClientProvider>
  );
}
