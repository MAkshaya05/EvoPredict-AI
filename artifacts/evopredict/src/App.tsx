import { useEffect, useRef } from "react";
import { ClerkProvider, SignIn, SignUp, Show, useClerk } from '@clerk/react';
import { publishableKeyFromHost } from '@clerk/react/internal';
import { shadcn } from '@clerk/themes';
import { Switch, Route, useLocation, Router as WouterRouter, Redirect } from 'wouter';
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";

import { AppLayout } from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import Predictions from "@/pages/predictions";
import PredictionDetail from "@/pages/prediction-detail";
import Monitoring from "@/pages/monitoring";
import Analytics from "@/pages/analytics";
import Assistant from "@/pages/assistant";

const clerkPubKey = publishableKeyFromHost(
  window.location.hostname,
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY,
);

const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error('Missing VITE_CLERK_PUBLISHABLE_KEY in .env file');
}

const clerkAppearance = {
  theme: shadcn,
  cssLayerName: "clerk",
  options: {
    logoPlacement: "inside" as const,
    logoLinkUrl: basePath || "/",
    logoImageUrl: `${window.location.origin}${basePath}/logo.svg`,
  },
  variables: {
    colorPrimary: "hsl(188 86% 53%)",
    colorForeground: "hsl(210 40% 98%)",
    colorMutedForeground: "hsl(215 20.2% 65.1%)",
    colorDanger: "hsl(0 62.8% 30.6%)",
    colorBackground: "hsl(226 44% 11%)",
    colorInput: "hsl(226 30% 18%)",
    colorInputForeground: "hsl(210 40% 98%)",
    colorNeutral: "hsl(226 30% 18%)",
    fontFamily: "'Inter', sans-serif",
    borderRadius: "0.75rem",
  },
  elements: {
    rootBox: "w-full flex justify-center",
    cardBox: "bg-[#0a0e1a] rounded-2xl w-[440px] max-w-full overflow-hidden border border-[#172136]",
    card: "!shadow-none !border-0 !bg-transparent !rounded-none",
    footer: "!shadow-none !border-0 !bg-transparent !rounded-none",
    headerTitle: "text-white",
    headerSubtitle: "text-gray-400",
    socialButtonsBlockButtonText: "text-white",
    formFieldLabel: "text-white",
    footerActionLink: "text-[#06b6d4]",
    footerActionText: "text-gray-400",
    dividerText: "text-gray-400",
    identityPreviewEditButton: "text-[#06b6d4]",
    formFieldSuccessText: "text-green-400",
    alertText: "text-white",
    logoBox: "",
    logoImage: "",
    socialButtonsBlockButton: "border-[#172136] bg-[#0d1323] hover:bg-[#172136]",
    formButtonPrimary: "bg-[#06b6d4] text-[#0a0e1a] hover:bg-[#0891b2]",
    formFieldInput: "bg-[#0d1323] border-[#172136] text-white focus:border-[#06b6d4] focus:ring-[#06b6d4]",
    footerAction: "",
    dividerLine: "bg-[#172136]",
    alert: "bg-[#0d1323] border-[#172136]",
    otpCodeFieldInput: "bg-[#0d1323] border-[#172136] text-white focus:border-[#06b6d4] focus:ring-[#06b6d4]",
    formFieldRow: "",
    main: "",
  },
};

function SignInPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const queryClient = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (
        prevUserIdRef.current !== undefined &&
        prevUserIdRef.current !== userId
      ) {
        queryClient.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, queryClient]);

  return null;
}

function LandingPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-center px-4">
      <div className="mb-8">
        <img src={`${basePath}/logo.svg`} alt="EvoPredict AI Logo" className="w-24 h-24 mx-auto" />
      </div>
      <h1 className="text-4xl md:text-6xl font-bold text-white mb-4 tracking-tight">EvoPredict <span className="text-primary">AI</span></h1>
      <p className="text-xl text-muted-foreground mb-8 max-w-2xl">
        Predictive Viral Mutation Intelligence System. Real-time tracking and advanced modeling for virologists and epidemiologists.
      </p>
      <div className="flex gap-4">
        <a href={`${basePath}/sign-in`} className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors">
          Sign In
        </a>
        <a href={`${basePath}/sign-up`} className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-card px-8 text-sm font-medium text-white hover:bg-accent transition-colors">
          Sign Up
        </a>
      </div>
    </div>
  );
}

function HomeRedirect() {
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <LandingPage />
      </Show>
    </>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Show when="signed-in">
        <AppLayout>{children}</AppLayout>
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
    </>
  );
}

const queryClient = new QueryClient();

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      appearance={clerkAppearance}
      signInUrl={`${basePath}/sign-in`}
      signUpUrl={`${basePath}/sign-up`}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <TooltipProvider>
          <Switch>
            <Route path="/" component={HomeRedirect} />
            <Route path="/sign-in/*?" component={SignInPage} />
            <Route path="/sign-up/*?" component={SignUpPage} />
            
            <Route path="/dashboard"><ProtectedRoute><Dashboard /></ProtectedRoute></Route>
            <Route path="/predictions"><ProtectedRoute><Predictions /></ProtectedRoute></Route>
            <Route path="/predictions/:id"><ProtectedRoute><PredictionDetail /></ProtectedRoute></Route>
            <Route path="/monitoring"><ProtectedRoute><Monitoring /></ProtectedRoute></Route>
            <Route path="/analytics"><ProtectedRoute><Analytics /></ProtectedRoute></Route>
            <Route path="/assistant"><ProtectedRoute><Assistant /></ProtectedRoute></Route>
            
            <Route component={NotFound} />
          </Switch>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <WouterRouter base={basePath}>
      <ClerkProviderWithRoutes />
    </WouterRouter>
  );
}

export default App;
