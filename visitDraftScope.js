import { createContext } from 'react';

// Every editor rendered inside a visit shares its identity. Missions and the
// historical unscoped autosave API remain independent of Intranet state.
export const VisitDraftScope = createContext(null);
