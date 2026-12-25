import { Component, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { ToastProvider } from './context/ToastContext';
import Layout from './components/Layout';
import OnboardingWizard from './components/OnboardingWizard';
import AuthModal from './components/AuthModal';
import Dashboard from './views/Dashboard';

const AIStudyRoom = lazy(() => import('./views/AIStudyRoom'));
const SaarthiTube = lazy(() => import('./views/SaarthiTube'));
const GroupStudy = lazy(() => import('./views/GroupStudy'));
const CGPARoadmap = lazy(() => import('./views/CGPARoadmap'));
const DailyTracker = lazy(() => import('./views/DailyTracker'));
const PYQBank = lazy(() => import('./views/PYQBank'));
const SourcesVault = lazy(() => import('./views/SourcesVault'));
const Settings = lazy(() => import('./views/Settings'));

function ViewFallback() {
  return (
    <div
      className="flex min-h-[320px] items-center justify-center bg-[var(--bg-app)] text-[13px] text-[var(--text-muted)]"
      role="status"
      aria-live="polite"
    >
      Loading view...
    </div>
  );
}

class ViewErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'Unexpected view error' };
  }
  componentDidUpdate(prevProps) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.hasError) {
      this.setState({ hasError: false, message: '' });
    }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-12 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center shadow-sm">
          <p className="font-serif text-xl font-medium text-[var(--text-primary)]">
            Something went wrong loading this view
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onRecover?.();
            }}
            className="mt-4 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
          >
            Return to Dashboard
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function AppShell() {
  const { profile, activeView, setActiveView } = useApp();

  if (!profile.onboardingComplete) {
    return (
      <>
        <OnboardingWizard />
        <AuthModal />
      </>
    );
  }

  let viewContent;
  switch (activeView) {
    case 'study-room':
      viewContent = <AIStudyRoom />;
      break;
    case 'saarthi-tube':
      viewContent = <SaarthiTube />;
      break;
    case 'group-study':
      viewContent = <GroupStudy />;
      break;
    case 'cgpa-roadmap':
      viewContent = <CGPARoadmap />;
      break;
    case 'daily-tracker':
      viewContent = <DailyTracker />;
      break;
    case 'pyq-bank':
      viewContent = <PYQBank />;
      break;
    case 'sources':
      viewContent = <SourcesVault />;
      break;
    case 'settings':
      viewContent = <Settings />;
      break;
    case 'dashboard':
    default:
      viewContent = <Dashboard />;
      break;
  }

  return (
    <>
      <Layout>
        <ViewErrorBoundary resetKey={activeView} onRecover={() => setActiveView('dashboard')}>
          <Suspense fallback={<ViewFallback />}>{viewContent}</Suspense>
        </ViewErrorBoundary>
      </Layout>
      <AuthModal />
    </>
  );
}

export default function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <AppShell />
      </ToastProvider>
    </AppProvider>
  );
}
