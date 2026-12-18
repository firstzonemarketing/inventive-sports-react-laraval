import {useQuery, useQueryClient} from '@tanstack/react-query';
import {useState, type FormEvent} from 'react';
import {api, get, message} from './api';

type Features = { shop_enabled: boolean; school_programmes_enabled: boolean };

export default function AdminControls() {
  const client = useQueryClient();
  const settings = useQuery({queryKey: ['settings'], queryFn: () => get<Features>('/settings')});
  const [features, setFeatures] = useState<Features>();
  const [featureResult, setFeatureResult] = useState('');
  const [passwordResult, setPasswordResult] = useState('');
  const [savingFeatures, setSavingFeatures] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const active = features ?? settings.data;

  async function saveFeatures(event: FormEvent) {
    event.preventDefault();
    if (!active) return;
    setSavingFeatures(true);
    setFeatureResult('');
    try {
      await api.patch('/admin/features', {
        shop_enabled: active.shop_enabled,
        school_programmes_enabled: active.school_programmes_enabled,
      });
      await client.invalidateQueries();
      setFeatures(undefined);
      setFeatureResult('Website features updated.');
    } catch (error) {
      setFeatureResult(message(error));
    } finally {
      setSavingFeatures(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSavingPassword(true);
    setPasswordResult('');
    try {
      await api.patch('/admin/password', Object.fromEntries(new FormData(form)));
      form.reset();
      setPasswordResult('Password updated.');
    } catch (error) {
      setPasswordResult(message(error));
    } finally {
      setSavingPassword(false);
    }
  }

  return <>
    <h1>Site controls</h1>
    <form className="admin-editor" onSubmit={saveFeatures}>
      <h2>Website features</h2>
      {settings.isError && <p role="alert">{message(settings.error)}</p>}
      {active && <fieldset disabled={savingFeatures}>
        <label>Shop <input type="checkbox" checked={active.shop_enabled}
          onChange={event => setFeatures({...active, shop_enabled: event.target.checked})}/></label>
        <label>School Programmes <input type="checkbox" checked={active.school_programmes_enabled}
          onChange={event => setFeatures({...active, school_programmes_enabled: event.target.checked})}/></label>
        <button className="button" disabled={!features}>Save features</button>
      </fieldset>}
      <p role="status">{featureResult}</p>
    </form>
    <form className="admin-editor" onSubmit={changePassword}>
      <h2>Change password</h2>
      <label>Current password <input name="current_password" type="password" autoComplete="current-password" required/></label>
      <label>New password <input name="password" type="password" autoComplete="new-password" minLength={12} required/></label>
      <label>Confirm new password <input name="password_confirmation" type="password" autoComplete="new-password" minLength={12} required/></label>
      <button className="button" disabled={savingPassword}>Update password</button>
      <p role="status">{passwordResult}</p>
    </form>
  </>;
}
