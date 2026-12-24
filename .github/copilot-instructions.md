# CommuteX Workspace Guidance

- Use React, TypeScript, Vite, and the existing CSS tokens for the frontend; use Express and Mongoose for the API.
- Keep demo-mode behavior visibly distinct from persisted, authenticated workflows. Never claim a payment, emergency alert, identity check, location share, or notification succeeded without provider confirmation.
- Do not expose private contact details or rider identities in public ride responses. Require explicit confirmation before booking or recurring travel.
- Keep route planning constrained by capacity, pickup-before-dropoff, time limits, and confirmed commitments. Document heuristic limitations.
- Do not score or recommend using protected characteristics. Ride count is not a safety measure; reviews require eligible completed bookings.
- Keep controls keyboard accessible, labeled, responsive, and respectful of reduced-motion preferences.
- Run `npm run lint`, `npm run build`, and `npm run test:api` after relevant changes. Use `npm run dev` for the frontend and `npm run dev:api` for the API.
