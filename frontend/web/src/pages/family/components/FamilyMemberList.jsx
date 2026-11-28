const ROLE_BADGE = {
  owner: 'text-bg-primary',
  admin: 'text-bg-info',
  member: 'text-bg-secondary',
};

/**
 * Family member list with role controls (owner only) and remove actions (Phase 8).
 */
export default function FamilyMemberList({
  members,
  myRole,
  currentUserId,
  onChangeRole,
  onRemoveMember,
  busy,
}) {
  return (
    <div className="card shadow-sm mb-3">
      <div className="card-body">
        <h2 className="section-heading mb-3">Members & Dependents</h2>
        {!members || members.length === 0 ? (
          <p className="text-supporting small mb-0">No members in this group yet.</p>
        ) : (
          <div className="table-responsive">
            <table className="table table-sm table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Relation</th>
                  <th>Role</th>
                  <th>Sharing</th>
                  <th>Sensitivities</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {members.map((m) => {
                  const isSelf = m.user_id && m.user_id === currentUserId;
                  const canEditRole =
                    myRole === 'owner' && m.role !== 'owner' && Boolean(m.user_id);
                  const canRemove =
                    !isSelf &&
                    (myRole === 'owner' || (myRole === 'admin' && m.role === 'member'));

                  return (
                    <tr key={m.id}>
                      <td className="small fw-semibold">
                        {m.name} {isSelf && <span className="text-muted">(You)</span>}
                      </td>
                      <td className="small text-muted">{m.relation_type}</td>
                      <td>
                        {canEditRole ? (
                          <select
                            className="form-select form-select-sm"
                            style={{ width: 'auto' }}
                            value={m.role}
                            onChange={(e) => onChangeRole(m.id, e.target.value)}
                            disabled={busy}
                            aria-label={`Role for ${m.name}`}
                          >
                            <option value="member">member</option>
                            <option value="admin">admin</option>
                          </select>
                        ) : (
                          <span className={`badge ${ROLE_BADGE[m.role] || 'text-bg-secondary'}`}>
                            {m.role}
                          </span>
                        )}
                      </td>
                      <td className="small">
                        {!m.user_id ? (
                          <span className="text-muted">Dependent</span>
                        ) : m.share_impact || m.share_actions ? (
                          <span className="badge text-bg-success">Opted in</span>
                        ) : (
                          <span className="badge text-bg-light border">Private</span>
                        )}
                      </td>
                      <td className="small text-muted">
                        {[...(m.health_conditions || []), ...(m.sensitivities || [])].join(', ') || '—'}
                      </td>
                      <td className="text-end">
                        {canRemove && (
                          <button
                            type="button"
                            className="btn btn-outline-danger btn-sm"
                            onClick={() => onRemoveMember(m)}
                            disabled={busy}
                            aria-label={`Remove ${m.name}`}
                          >
                            <i className="bi bi-trash" aria-hidden="true" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
