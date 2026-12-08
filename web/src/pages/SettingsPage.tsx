import KnownDevices from '../features/profile/KnownDevices'
import ServerSettings from '../features/auth/ServerSettings'
import SubscriptionSettings from '../features/subscription/SubscriptionSettings';
import MusicPreferences from '../features/profile/MusicPreferences';
import PrivacySettings from '../features/profile/PrivacySettings';
import GoogleAccount from '../features/profile/GoogleAccount';
import type { Auth } from '../features/auth/useAuth';

export default function SettingsPage({ auth }: { auth: Auth }) {
  return (
    <>
      <h1>Paramètres</h1>
      <ServerSettings />
      <SubscriptionSettings key={auth.token} auth={auth} />
      <MusicPreferences auth={auth} />
      <PrivacySettings auth={auth} />
      <GoogleAccount auth={auth} />
      <KnownDevices key={auth.token} token={auth.token} />
    </>
  );
}
