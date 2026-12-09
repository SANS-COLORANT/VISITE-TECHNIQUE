/** A local, lossless counterpart to the immutable Intranet wire snapshot. */
export const migration058 = {
  version: 58,
  name: 'intranet_visit_snapshots',
  sql: `
    CREATE TABLE IF NOT EXISTS api_visit_snapshots (
      envoi_id TEXT PRIMARY KEY,
      visite_id TEXT NOT NULL REFERENCES visites(id) ON DELETE CASCADE,
      format_version INTEGER NOT NULL DEFAULT 1,
      payload_json TEXT NOT NULL,
      state_json TEXT NOT NULL,
      fingerprint_json TEXT NOT NULL,
      media_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'queued' CHECK(status IN ('queued','synced')),
      remote_visit_id TEXT,
      captured_at TEXT NOT NULL,
      acknowledged_at TEXT,
      updated_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_visit_snapshot_visit
      ON api_visit_snapshots(visite_id,status,captured_at);
    CREATE TABLE IF NOT EXISTS api_visit_snapshot_photo_acks (
      envoi_id TEXT NOT NULL REFERENCES api_visit_snapshots(envoi_id) ON DELETE CASCADE,
      photo_id TEXT NOT NULL,
      row_json TEXT NOT NULL,
      acknowledged_at TEXT NOT NULL,
      PRIMARY KEY(envoi_id,photo_id)
    );
    -- SQL retirement is atomic; native cleanup is retried after commit.
    -- Paths are relative to the application document directory after backup.
    CREATE TABLE IF NOT EXISTS api_visit_snapshot_gc (
      path TEXT PRIMARY KEY,
      visite_id TEXT NOT NULL,
      scheduled_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_visit_snapshot_gc_visit
      ON api_visit_snapshot_gc(visite_id,scheduled_at);
    CREATE TRIGGER IF NOT EXISTS api_photo_prevent_uncertain_delete BEFORE DELETE ON photos
      WHEN EXISTS(SELECT 1 FROM api_visit_photo_outbox o WHERE o.photo_id=OLD.id AND (
        o.status IN ('sending','retry','auth_error')
        OR (o.status='pending' AND o.attempt_count>0)
        OR o.error_code IN ('invalid_photo_ack','invalid_ack','idempotency_conflict','http_redirect_blocked')
      ))
    BEGIN
      SELECT RAISE(ABORT,'Envoi photo en cours ou résultat à vérifier. Termine la synchronisation avant de supprimer cette photo.');
    END;

    -- Older ACKs do not have a full local snapshot. In particular a deleted
    -- photo also cascades its photo ACK, so COUNT/JOIN cannot detect its loss.
    -- This counter survives that deletion, including several edits in a second.
    CREATE TABLE IF NOT EXISTS api_visit_local_revisions (
      visite_id TEXT PRIMARY KEY REFERENCES visites(id) ON DELETE CASCADE,
      revision INTEGER NOT NULL DEFAULT 0
    );
    ALTER TABLE api_visit_outbox ADD COLUMN local_revision INTEGER NOT NULL DEFAULT 0;
    CREATE TRIGGER IF NOT EXISTS api_local_photo_revision_insert AFTER INSERT ON photos
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;
    CREATE TRIGGER IF NOT EXISTS api_local_photo_revision_delete AFTER DELETE ON photos
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;
    CREATE TRIGGER IF NOT EXISTS api_local_photo_revision_update AFTER UPDATE ON photos
      WHEN OLD.uri IS NOT NEW.uri OR OLD.label IS NOT NEW.label
        OR OLD.entite_key IS NOT NEW.entite_key OR OLD.inclure_export IS NOT NEW.inclure_export
        OR OLD.libelle_personnalise IS NOT NEW.libelle_personnalise
        OR OLD.visite_id IS NOT NEW.visite_id
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_points_mesure_visite_insert AFTER INSERT ON points_mesure_visite
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_points_mesure_visite_delete AFTER DELETE ON points_mesure_visite
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_points_mesure_visite_update AFTER UPDATE ON points_mesure_visite
      WHEN OLD.id IS NOT NEW.id OR OLD.visite_id IS NOT NEW.visite_id OR OLD.libelle IS NOT NEW.libelle OR OLD.unite IS NOT NEW.unite OR OLD.valeur IS NOT NEW.valeur
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_values_insert AFTER INSERT ON remar_values
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_values_delete AFTER DELETE ON remar_values
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_values_update AFTER UPDATE ON remar_values
      WHEN OLD.visite_id IS NOT NEW.visite_id OR OLD.owner_type IS NOT NEW.owner_type OR OLD.owner_id IS NOT NEW.owner_id OR OLD.panel_id IS NOT NEW.panel_id OR OLD.section_code IS NOT NEW.section_code OR OLD.cle IS NOT NEW.cle OR OLD.valeur IS NOT NEW.valeur OR OLD.avis IS NOT NEW.avis OR OLD.commentaire IS NOT NEW.commentaire OR OLD.source_visite_id IS NOT NEW.source_visite_id
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_item_visits_insert AFTER INSERT ON remar_item_visits
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_item_visits_delete AFTER DELETE ON remar_item_visits
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_item_visits_update AFTER UPDATE ON remar_item_visits
      WHEN OLD.visite_id IS NOT NEW.visite_id OR OLD.item_id IS NOT NEW.item_id
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_report_focus_insert AFTER INSERT ON remar_report_focus
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_report_focus_delete AFTER DELETE ON remar_report_focus
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remar_report_focus_update AFTER UPDATE ON remar_report_focus
      WHEN OLD.visite_id IS NOT NEW.visite_id OR OLD.famille IS NOT NEW.famille OR OLD.equipement_id IS NOT NEW.equipement_id
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;







    CREATE TRIGGER IF NOT EXISTS api_local_remarques_insert AFTER INSERT ON remarques
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remarques_delete AFTER DELETE ON remarques
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_remarques_update AFTER UPDATE ON remarques
      WHEN OLD.visite_id IS NOT NEW.visite_id OR OLD.controle_key IS NOT NEW.controle_key OR OLD.poste IS NOT NEW.poste OR OLD.prestation IS NOT NEW.prestation OR OLD.delai IS NOT NEW.delai OR OLD.estimatif IS NOT NEW.estimatif OR OLD.origine IS NOT NEW.origine OR OLD.reference_onglet IS NOT NEW.reference_onglet OR OLD.reference_type IS NOT NEW.reference_type OR OLD.reference_id IS NOT NEW.reference_id OR OLD.reference_libelle IS NOT NEW.reference_libelle OR OLD.criticite IS NOT NEW.criticite OR OLD.criticite_defaut IS NOT NEW.criticite_defaut OR OLD.criticite_modifiee IS NOT NEW.criticite_modifiee OR OLD.intranet_date_reserve IS NOT NEW.intranet_date_reserve OR OLD.intranet_delai IS NOT NEW.intranet_delai OR OLD.intranet_etat_avancement IS NOT NEW.intranet_etat_avancement OR OLD.perimetre IS NOT NEW.perimetre
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_notes_insert AFTER INSERT ON notes
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_notes_delete AFTER DELETE ON notes
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_notes_update AFTER UPDATE ON notes
      WHEN OLD.visite_id IS NOT NEW.visite_id OR OLD.contenu IS NOT NEW.contenu
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT NEW.visite_id,1 FROM visites WHERE id=NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT OLD.visite_id,1 FROM visites WHERE id=OLD.visite_id AND OLD.visite_id IS NOT NEW.visite_id
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;

    CREATE TRIGGER IF NOT EXISTS api_local_signature_insert AFTER INSERT ON _meta
      WHEN substr(NEW.key,1,17)='signature_visite_'
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT id,1 FROM visites WHERE id=substr(NEW.key,18)
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;
    CREATE TRIGGER IF NOT EXISTS api_local_signature_delete AFTER DELETE ON _meta
      WHEN substr(OLD.key,1,17)='signature_visite_'
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT id,1 FROM visites WHERE id=substr(OLD.key,18)
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;
    CREATE TRIGGER IF NOT EXISTS api_local_signature_update AFTER UPDATE ON _meta
      WHEN (OLD.key IS NOT NEW.key OR OLD.value IS NOT NEW.value)
        AND (substr(NEW.key,1,17)='signature_visite_' OR substr(OLD.key,1,17)='signature_visite_')
    BEGIN
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT id,1 FROM visites WHERE id=substr(NEW.key,18) AND substr(NEW.key,1,17)='signature_visite_'
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
      INSERT INTO api_visit_local_revisions(visite_id,revision)
        SELECT id,1 FROM visites WHERE id=substr(OLD.key,18) AND substr(OLD.key,1,17)='signature_visite_' AND OLD.key IS NOT NEW.key
        ON CONFLICT(visite_id) DO UPDATE SET revision=revision+1;
    END;
  `,
};
