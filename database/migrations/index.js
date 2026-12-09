import { migration001 } from './001_legacy_schema.js';
import { migration002 } from './002_domain_foundations.js';
import { migration003 } from './003_equipment_catalog.js';
import { migration004 } from './004_persistent_equipment.js';
import { migration005 } from './005_persistent_networks_meters.js';
import { migration006 } from './006_remark_links.js';
import { migration007 } from './007_express_visits.js';
import { migration008 } from './008_equipment_reference_details.js';
import { migration009 } from './009_catalog_provenance_media.js';
import { migration010 } from './010_catalog_search_indexes.js';
import { migration011 } from './011_catalog_experience.js';
import { migration012 } from './012_site_geolocation.js';
import { migration013 } from './013_material_excel_fields.js';
import { migration014 } from './014_native_production_cleanup.js';
import { migration015 } from './015_visit_runtime_indexes.js';
import { migration016 } from './016_visit_template_id.js';
import { migration017 } from './017_patrimoine_history.js';
import { migration018 } from './018_remark_element_labels.js';
import { migration019 } from './019_equipment_trame_usage.js';
import { migration020 } from './020_site_plan.js';
import { migration021 } from './021_pre_allumage_modular.js';
import { migration022 } from './022_lab_3d_site.js';
import { migration023 } from './023_reserve_severity.js';
import { migration024 } from './024_site_groups.js';
import { migration025 } from './025_pre_allumage_referentials.js';
import { migration026 } from './026_pre_allumage_primary_usage.js';
import { migration027 } from './027_symfony_api_cache.js';
import { migration028 } from './028_symfony_preparation_integrity.js';
import { migration029 } from './029_symfony_client_site_relations.js';
import { migration030 } from './030_large_client_performance_indexes.js';
import { migration031 } from './031_latest_visit_photos.js';
import { migration032 } from './032_photo_reference_workflow.js';
import { migration033 } from './033_intranet_visit_outbox.js';
import { migration034 } from './034_intranet_local_name_sync.js';
import { migration035 } from './035_client_site_images.js';
import { migration036 } from './036_intranet_visit_photo_outbox.js';
import { migration037 } from './037_intranet_server_schema_alignment.js';
import { migration038 } from './038_intranet_structure_creation.js';
import { migration039 } from './039_intranet_structure_outbox_alignment.js';
import { migration040 } from './040_missions_core.js';
import { migration041 } from './041_missions_architecture.js';
import { migration042 } from './042_missions_complete_tooling.js';
import { migration043 } from './043_missions_measurement_campaigns.js';
import { migration044 } from './044_heat_network_perimeters.js';
import { migration045 } from './045_meter_export_destination.js';
import { migration046 } from './046_visit_equipment_confirmation.js';
import { migration047 } from './047_tournee_cibles.js';
import { migration048 } from './048_photo_local_visibility.js';
import { migration049 } from './049_remar_dynamic_components.js';
import { migration050 } from './050_ecs_loop_return_temperature.js';
import { migration051 } from './051_ecs_storage_temperature.js';
import { migration052 } from './052_mission_modules_models.js';
import { migration053 } from './053_mission_forms.js';
import { migration054 } from './054_mission_vocabulary.js';
import { migration055 } from './055_mission_network_trace.js';
import { migration056 } from './056_mission_milestones.js';
import { migration057 } from './057_mission_my_tables.js';
import { migration058 } from './058_intranet_visit_snapshots.js';

export const MIGRATIONS = Object.freeze([
  migration001, migration002, migration003, migration004, migration005,
  migration006, migration007, migration008, migration009, migration010,
  migration011, migration012, migration013, migration014, migration015,
  migration016, migration017, migration018, migration019, migration020,
  migration021, migration022, migration023, migration024, migration025,
  migration026, migration027, migration028, migration029, migration030,
  migration031, migration032, migration033, migration034, migration035,
  migration036, migration037, migration038, migration039, migration040,
  migration041, migration042, migration043, migration044, migration045, migration046, migration047, migration048, migration049, migration050, migration051,
  migration052, migration053, migration054, migration055, migration056, migration057, migration058,
]);
