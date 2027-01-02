export default function AuthenticatorField() {
  return (
    <label style={{ display: 'grid', gap: '0.4rem', fontSize: '0.9rem', marginBottom: '1rem' }}>
      Authenticator app code
      <input
        name="mfaCode"
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        pattern="[0-9]{6}"
        maxLength={6}
        placeholder="6 digits"
        required
        style={{ width: '100%', padding: '0.75rem', border: '1px solid #94a3b8', borderRadius: '0.5rem' }}
      />
    </label>
  );
}
