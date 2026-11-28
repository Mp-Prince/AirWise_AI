import { useState } from 'react';
import LoadingSpinner from '../../../components/common/LoadingSpinner.jsx';

/**
 * Modal for generating one-time family invite codes or adding a dependent profile (Phase 8).
 */
export default function InviteMemberModal({
  show,
  onClose,
  onGenerateInvite,
  inviteInfo,
  onAddDependent,
  busy,
}) {
  const [tab, setTab] = useState('invite');
  const [copied, setCopied] = useState(false);
  const [depForm, setDepForm] = useState({
    name: '',
    relation_type: 'child',
    sensitivities: '',
  });

  if (!show) return null;

  const handleCopy = async () => {
    if (!inviteInfo?.invite_code) return;
    try {
      await navigator.clipboard.writeText(inviteInfo.invite_code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleDependentSubmit = async (e) => {
    e.preventDefault();
    if (!depForm.name.trim()) return;
    await onAddDependent({
      name: depForm.name.trim(),
      relation_type: depForm.relation_type,
      sensitivities: depForm.sensitivities
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    setDepForm({ name: '', relation_type: 'child', sensitivities: '' });
  };

  return (
    <div
      className="modal show d-block"
      tabIndex="-1"
      role="dialog"
      style={{ backgroundColor: 'rgba(0,0,0,0.5)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h5 className="modal-title">Invite or Add Family Member</h5>
            <button type="button" className="btn-close" onClick={onClose} aria-label="Close" />
          </div>
          <div className="modal-body">
            <ul className="nav nav-tabs mb-3">
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link ${tab === 'invite' ? 'active' : ''}`}
                  onClick={() => setTab('invite')}
                >
                  Invite Code
                </button>
              </li>
              <li className="nav-item">
                <button
                  type="button"
                  className={`nav-link ${tab === 'dependent' ? 'active' : ''}`}
                  onClick={() => setTab('dependent')}
                >
                  Add Dependent
                </button>
              </li>
            </ul>

            {tab === 'invite' ? (
              <div>
                <p className="small text-supporting">
                  Generate an expiring invitation code to share with a family member. Only a secure
                  hash of the code is stored on the server.
                </p>
                <button
                  type="button"
                  className="btn btn-primary btn-sm mb-3"
                  onClick={onGenerateInvite}
                  disabled={busy}
                >
                  {busy ? <LoadingSpinner size="sm" className="me-1" /> : null}
                  Generate Invite Code
                </button>
                {inviteInfo && (
                  <div className="alert alert-success small mb-0">
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <code className="fs-6 fw-bold">{inviteInfo.invite_code}</code>
                      <button
                        type="button"
                        className="btn btn-outline-success btn-sm"
                        onClick={handleCopy}
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </button>
                    </div>
                    <div className="text-muted mt-1">
                      Expires: {new Date(inviteInfo.expires_at).toLocaleString()}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <form onSubmit={handleDependentSubmit}>
                <div className="mb-3">
                  <label className="form-label small" htmlFor="dep-name">Name *</label>
                  <input
                    id="dep-name"
                    type="text"
                    className="form-control form-control-sm"
                    value={depForm.name}
                    onChange={(e) => setDepForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="e.g., Aarav"
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small" htmlFor="dep-rel">Relation</label>
                  <select
                    id="dep-rel"
                    className="form-select form-select-sm"
                    value={depForm.relation_type}
                    onChange={(e) => setDepForm((p) => ({ ...p, relation_type: e.target.value }))}
                  >
                    <option value="child">Child</option>
                    <option value="elder">Older adult</option>
                    <option value="spouse">Spouse / Partner</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="mb-3">
                  <label className="form-label small" htmlFor="dep-sens">Sensitivities (comma-separated)</label>
                  <input
                    id="dep-sens"
                    type="text"
                    className="form-control form-control-sm"
                    value={depForm.sensitivities}
                    onChange={(e) => setDepForm((p) => ({ ...p, sensitivities: e.target.value }))}
                    placeholder="e.g., Asthma, Pollen"
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" disabled={busy}>
                  Add Dependent Profile
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
