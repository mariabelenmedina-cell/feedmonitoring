import { Route, Routes } from 'react-router-dom';
import authConfig from '../authConfig';
import { DefaultsProvider, ErrorModalContextProvider } from './contexts';
import SuperLayout from './layout/SuperLayout';
import FeedMonitoringPage from './pages/FeedMonitoringPage';

export default function App() {
  return (
    <ErrorModalContextProvider>
      <DefaultsProvider>
        <Routes>
          {['/', '/home'].map((path) => (
            <Route
              key={path}
              path={path}
              element={(
                <SuperLayout redirectPath={authConfig.redirectPath}>
                  <FeedMonitoringPage />
                </SuperLayout>
              )}
            />
          ))}
        </Routes>
      </DefaultsProvider>
    </ErrorModalContextProvider>
  );
}
