/**
 * Honest indoor-air science note for Plant Advisor (Phase 10).
 */
export default function PlantSafetyNote({ contextAdvisory, scienceDisclaimer, hasChildDependent }) {
  return (
    <div className="alert alert-light border mb-3 small" role="note">
      <div className="d-flex align-items-start gap-2">
        <i className="bi bi-info-circle text-primary fs-5 flex-shrink-0" aria-hidden="true" />
        <div>
          {contextAdvisory && <div className="fw-medium mb-1">{contextAdvisory}</div>}
          {hasChildDependent && (
            <div className="text-primary mb-1">
              <i className="bi bi-shield-check me-1" aria-hidden="true" />
              Child-safe default active: your household profile/family includes a child or pregnancy sensitivity, so toxic houseplants are hidden by default.
            </div>
          )}
          <div className="text-supporting mb-0">
            {scienceDisclaimer ||
              'Houseplants support indoor comfort and mild trace VOC absorption, but do not replace closed windows or HEPA filtration during PM2.5 pollution spikes.'}
          </div>
        </div>
      </div>
    </div>
  );
}
