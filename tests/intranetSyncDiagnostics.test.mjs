import test from 'node:test';
import assert from 'node:assert/strict';
import { appendClientSyncError, buildClientSyncReport, serverViolationMessages } from '../intranetSyncDiagnostics.js';
import { sourceCallback } from './helpers/localNavigationHarness.mjs';
import { syncedState, syncUiFixture } from './helpers/visitSyncUiHarness.mjs';

const emptyBilan = () => ({ envoyees: [], enAttente: [], aConfirmer: [], enErreur: [], enCours: 0, total: 1 });
const reasons = () => Array.from({ length: 30 }, (_, index) => `Critère de test ${String(index + 1).padStart(2, '0')} : correspondance à vérifier.`);
const validationError = () => Object.assign(new Error('30 éléments empêchent l’envoi vers l’Intranet.'), {
  code: 'local_validation_failed', issues: reasons(),
});

test('a client diagnostic retains all thirty distinct reasons and the catalogue outside its preview', () => {
  const bilan = emptyBilan(), error = validationError();
  error.issues.push(`  ${error.issues[0]}  `, '', null, { request: 'never render objects' });
  error.remoteCriteriaDiagnostic = 'Trame de test\ncat 10 : Local\ncrit 20 : Point de contrôle';
  appendClientSyncError(bilan, 'Site de test · Chaufferie', error);
  assert.equal(bilan.enErreur.length, 1);
  assert.equal(bilan.enErreur[0].includes('\n'), false, 'legacy summaries remain single line');
  assert.equal(bilan.erreursDetaillees[0].issues.length, 30, 'duplicate/empty/invalid reasons are removed');
  const report = buildClientSyncReport(bilan);
  assert.equal(report.title, 'Bilan : des visites restent à vérifier');
  assert.equal(report.hasDetails, true);
  assert.match(report.preview, /30 éléments/);
  assert.equal(report.preview.includes('Critère de test'), false, 'initial view is a short result summary');
  assert.equal(report.preview.includes('crit 20'), false);
  for (const reason of reasons()) assert.equal(report.detail.split(reason).length - 1, 1, reason);
  assert.match(report.detail, /30\. Critère de test 30/);
  assert.match(report.detail, /crit 20 : Point de contrôle/);
  assert.equal(report.detail.includes('À corriger'), false, 'the full report does not repeat the preview error section');
});

test('only allowlisted diagnostic text is retained; request objects and authentication data are excluded', () => {
  const bilan = emptyBilan();
  const error = Object.assign(new Error('Référence absente.\nAuthorization: DPoP secret-header\nVérifier la trame.'), {
    issues: ['Critère inconnu.', 'Transport Bearer secret-bearer', 'access_token="secret-token"'],
    remoteCriteriaDiagnostic: 'Catalogue de test',
    payload_json: '{"private_key":"secret-payload"}',
    response: { access_token: 'secret-response' },
    request: { headers: { authorization: 'secret-request' } },
    stack: 'secret-stack',
  });
  error.request.cycle = error;
  appendClientSyncError(bilan, 'Site de test', error);
  const serialized = JSON.stringify(bilan);
  assert.doesNotMatch(serialized, /secret-|payload_json|request|response|stack/);
  const report = buildClientSyncReport(bilan);
  assert.doesNotMatch(report.detail, /secret-/);
  assert.match(report.detail, /Vérifier la trame/);
  assert.match(report.detail, /\[masqué\]/);
});

test('the preview is bounded by item count and line length while the full report retains every legacy error', () => {
  const bilan = emptyBilan();
  bilan.total = 40;
  bilan.enCours = 2;
  bilan.envoyees = ['Visite confirmée A'];
  bilan.enAttente = ['Visite en attente A'];
  bilan.aConfirmer = ['Matériel à confirmer'];
  bilan.enErreur = Array.from({ length: 40 }, (_, index) => `Erreur ${index + 1} : ${'x'.repeat(1000)}\nDétail historique ${index + 1}.`);
  const report = buildClientSyncReport(bilan, { unresolved: 1 });
  assert.ok(report.preview.length < 2300, 'long errors cannot make the initial modal unbounded');
  assert.match(report.preview, /34 autre\(s\)/);
  assert.equal(report.preview.includes('Erreur 7 :'), false);
  assert.equal(report.preview.includes('Détail historique'), false);
  assert.match(report.detail, /Erreur 40/);
  assert.match(report.detail, /Détail historique 40/);
  assert.match(report.detail, /Visite confirmée A/);
  assert.match(report.detail, /Visite en attente A/);
  assert.match(report.detail, /Matériel à confirmer/);
  assert.match(report.detail, /2 visite\(s\) encore en cours/);
  assert.match(report.detail, /1 visite\(s\) ont un local Intranet à choisir/);
});

test('a single reason is not duplicated and simple errors keep their complete message', () => {
  const bilan = emptyBilan();
  appendClientSyncError(bilan, 'Visite A', { message: 'Date invalide.', issues: ['Date invalide.'] });
  appendClientSyncError(bilan, 'Visite B', new Error('Connexion interrompue.\nRéessayer après reconnexion.'));
  appendClientSyncError(bilan, 'Visite C', 'Message historique');
  const report = buildClientSyncReport(bilan);
  assert.equal(report.detail.split('Date invalide.').length - 1, 1);
  assert.match(report.detail, /Réessayer après reconnexion/);
  assert.match(report.detail, /Message historique/);
});

test('new details stay attached to their own error when legacy entries precede and follow them', () => {
  const bilan = emptyBilan();
  bilan.enErreur.push('Site ancien : erreur réseau.');
  appendClientSyncError(bilan, 'Site contrôlé', validationError());
  bilan.enErreur.push('Autre site : photo à préparer.');
  const detail = buildClientSyncReport(bilan).detail;
  assert.ok(detail.indexOf('Site ancien') < detail.indexOf('Site contrôlé'));
  assert.ok(detail.indexOf(reasons()[29]) < detail.indexOf('Autre site'));
  assert.equal(detail.split(reasons()[29]).length - 1, 1);
});

test('server diagnostics include every path/message without leaking rejected values or raw rows', () => {
  const row = {
    violations_json: JSON.stringify([
      { path: 'visites[0].date', message: 'Date invalide.', invalidValue: 'secret-value' },
      { path: 'visites[0].localId', message: 'Local refusé.', access_token: 'secret-token' },
      { path: 'visites[0].date', message: 'Date invalide.' },
    ]),
    payload_json: 'secret-payload',
  };
  assert.deepEqual(serverViolationMessages(row), ['visites[0].date · Date invalide.', 'visites[0].localId · Local refusé.']);
  assert.deepEqual(serverViolationMessages({ violations_json: '{invalid' }), []);
  assert.deepEqual(serverViolationMessages({ violations_json: '{"message":"not an array"}' }), []);
  assert.deepEqual(serverViolationMessages({ violations_json: '[null,{},true]' }), []);
});

test('the real grouped-send catch retains thirty local reasons and never starts the visit transport', async t => {
  const f = syncUiFixture(); t.after(() => f.close());
  f.setState('v', syncedState('v', { row: null, synchronized: false, canRestore: false }));
  f.handlers.queue = async () => { throw validationError(); };
  const bilan = await f.load('IntranetVisitSync.js').envoyerVisitesClient('client', { visiteIds: ['v'] });
  assert.equal(bilan.envoyees.length, 0);
  assert.equal(bilan.enErreur.length, 1);
  assert.deepEqual(bilan.erreursDetaillees[0].issues, reasons());
  assert.equal(f.events.some(([kind]) => kind === 'send'), false, 'diagnostics do not bypass the validator');
  assert.match(buildClientSyncReport(bilan).detail, /30\. Critère de test 30/);
});

test('the real grouped-send server-error branch retains all violations and its HTTP summary', async t => {
  const f = syncUiFixture(); t.after(() => f.close());
  f.setState('v', syncedState('v', { row: null, synchronized: false, canRestore: false }));
  f.handlers.queue = async id => f.setState(id, syncedState(id, {
    synchronized: false, row: { ...syncedState(id).row, status: 'pending' },
  }));
  f.handlers.send = async id => f.setState(id, syncedState(id, {
    synchronized: false,
    row: { ...syncedState(id).row, status: 'validation_error', http_status: 422,
      violations_json: JSON.stringify([
        { path: 'visites[0].localId', message: 'Local refusé.' },
        { path: 'visites[0].date', message: 'Date invalide.' },
      ]) },
  }));
  const bilan = await f.load('IntranetVisitSync.js').envoyerVisitesClient('client', { visiteIds: ['v'] });
  assert.equal(bilan.enErreur.length, 1);
  assert.match(bilan.enErreur[0], /HTTP 422/);
  assert.equal(bilan.erreursDetaillees[0].issues.length, 2);
  const report = buildClientSyncReport(bilan);
  assert.match(report.detail, /visites\[0\]\.date · Date invalide/);
  assert.equal(report.detail.split('Local refusé.').length - 1, 1, 'the first violation is not repeated in the HTTP heading');
});

test('material confirmations keep their existing category and are not converted into validation failures', async t => {
  const f = syncUiFixture(); t.after(() => f.close());
  f.setState('v', syncedState('v', { row: null, synchronized: false, canRestore: false }));
  f.handlers.queue = async () => { throw Object.assign(new Error('Confirmer le listing.'), { code: 'material_replacement_confirmation_required' }); };
  const bilan = await f.load('IntranetVisitSync.js').envoyerVisitesClient('client', { visiteIds: ['v'] });
  assert.deepEqual(bilan.enErreur, []);
  assert.equal(bilan.aConfirmer.length, 1);
  assert.match(buildClientSyncReport(bilan).detail, /confirmation du listing matériel requise/);
});

test('the real client callback opens the bounded summary, and its actions inspect and share the complete report', async () => {
  const bilan = emptyBilan();
  appendClientSyncError(bilan, 'Site A · Local A', validationError());
  let state = null;
  const updates = [];
  const setBilanDetailEnvoi = value => { state = typeof value === 'function' ? value(state) : value; updates.push(state); };
  const context = { active: true, sending: false }, shares = [], alerts = [];
  const callback = sourceCallback('ClientSitesScreen.js', 'envoyerTout', {
    syncContextRef: { current: context }, envoiEnCours: null, clientId: 'client',
    setBilanDetailEnvoi, setEnvoiVolume() {}, setSuiviEnvoiIds() {}, setSuiviEnvoiVisible() {}, setEnvoiEnCours() {},
    envoyerVisitesClient: async () => bilan, setSelectionEnvoiVisible() {}, chargerTournee: async () => {},
    listerVisitesAEnvoyerClient: async () => ({ aEnvoyer: [] }), buildClientSyncReport,
    Alert: { alert: (...args) => alerts.push(args) },
  });
  await callback(['v']);
  assert.equal(context.sending, false);
  assert.equal(state.afficherDetails, false);
  assert.equal(state.preview.includes(reasons()[29]), false);
  assert.ok(state.detail.includes(reasons()[29]));
  assert.deepEqual(alerts, []);
  const toggle = sourceCallback('ClientSitesScreen.js', 'basculerDetailsEnvoi', { setBilanDetailEnvoi });
  toggle(); assert.equal(state.afficherDetails, true);
  toggle(); assert.equal(state.afficherDetails, false);
  const share = sourceCallback('ClientSitesScreen.js', 'partagerBilanEnvoi', {
    bilanDetailEnvoi: state,
    Share: { share: async payload => shares.push(payload) },
    Alert: { alert: (...args) => alerts.push(args) },
  });
  await share();
  assert.equal(shares.length, 1);
  assert.equal(shares[0].message, `METRA — ${state.title}\n\n${state.detail}`);
  assert.ok(shares[0].message.includes(reasons()[29]), 'sharing while the summary is visible still includes the final reason');
  setBilanDetailEnvoi(null); toggle(); assert.equal(state, null, 'a closed report is not reopened by an old toggle');
});

test('the real share action reports a platform failure and does nothing after closing', async () => {
  const alerts = [];
  let calls = 0;
  const dependencies = {
    bilanDetailEnvoi: { title: 'Bilan', detail: 'Diagnostic complet' },
    Share: { share: async () => { calls += 1; throw new Error('Partage indisponible'); } },
    Alert: { alert: (...args) => alerts.push(args) },
  };
  await sourceCallback('ClientSitesScreen.js', 'partagerBilanEnvoi', dependencies)();
  assert.deepEqual(alerts, [['Partage impossible', 'Partage indisponible']]);
  await sourceCallback('ClientSitesScreen.js', 'partagerBilanEnvoi', { ...dependencies, bilanDetailEnvoi: null })();
  assert.equal(calls, 1);
});
