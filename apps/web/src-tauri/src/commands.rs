use crate::{calculate_kpis, AppError, GrafanaAlert, Incident, KpiMetrics, ProcessedAlert};
use std::fs;

#[tauri::command]
pub async fn load_alerts_from_file(path: String) -> Result<Vec<ProcessedAlert>, AppError> {
    let contents = fs::read_to_string(&path)?;
    let raw_alerts: Vec<GrafanaAlert> = serde_json::from_str(&contents)?;
    let processed: Vec<ProcessedAlert> = raw_alerts.into_iter().map(ProcessedAlert::from).collect();
    Ok(processed)
}

#[tauri::command]
pub fn process_alerts_json(json_content: String) -> Result<Vec<ProcessedAlert>, AppError> {
    let raw_alerts: Vec<GrafanaAlert> = serde_json::from_str(&json_content)?;
    let processed: Vec<ProcessedAlert> = raw_alerts.into_iter().map(ProcessedAlert::from).collect();
    Ok(processed)
}

#[tauri::command]
pub fn calculate_kpis_command(alerts: Vec<ProcessedAlert>, incidents: Vec<Incident>) -> KpiMetrics {
    calculate_kpis(&alerts, &incidents)
}

#[tauri::command]
pub fn set_alert_invalid(
    mut alerts: Vec<ProcessedAlert>,
    alert_id: u64,
    is_invalid: bool,
) -> Vec<ProcessedAlert> {
    if let Some(alert) = alerts.iter_mut().find(|a| a.id == alert_id) {
        alert.is_invalid = is_invalid;
    }
    alerts
}

#[tauri::command]
pub fn attach_alert_to_incident(
    mut alerts: Vec<ProcessedAlert>,
    mut incidents: Vec<Incident>,
    alert_id: u64,
    incident_id: String,
) -> (Vec<ProcessedAlert>, Vec<Incident>) {
    if let Some(alert) = alerts.iter_mut().find(|a| a.id == alert_id) {
        alert.attached_incident_id = Some(incident_id.clone());
    }
    if let Some(incident) = incidents.iter_mut().find(|i| i.id == incident_id) {
        if !incident.attached_alert_ids.contains(&alert_id) {
            incident.attached_alert_ids.push(alert_id);
        }
    }
    (alerts, incidents)
}

#[tauri::command]
pub fn detach_alert_from_incident(
    mut alerts: Vec<ProcessedAlert>,
    mut incidents: Vec<Incident>,
    alert_id: u64,
) -> (Vec<ProcessedAlert>, Vec<Incident>) {
    let incident_id = alerts
        .iter()
        .find(|a| a.id == alert_id)
        .and_then(|a| a.attached_incident_id.clone());

    if let Some(alert) = alerts.iter_mut().find(|a| a.id == alert_id) {
        alert.attached_incident_id = None;
    }

    if let Some(id) = incident_id {
        if let Some(incident) = incidents.iter_mut().find(|i| i.id == id) {
            incident.attached_alert_ids.retain(|&aid| aid != alert_id);
        }
    }

    (alerts, incidents)
}
