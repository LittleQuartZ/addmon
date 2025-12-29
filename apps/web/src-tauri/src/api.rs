use axum::{
    extract::DefaultBodyLimit,
    http::StatusCode,
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use serde::Deserialize;

use crate::{calculate_kpis, pair_alerts, GrafanaAlert, Incident, KpiMetrics, ProcessedAlert};

#[derive(Deserialize)]
pub struct ProcessAlertsRequest {
    json_content: String,
}

pub async fn process_alerts_handler(
    Json(req): Json<ProcessAlertsRequest>,
) -> Result<Json<Vec<ProcessedAlert>>, AppError> {
    let raw_alerts: Vec<GrafanaAlert> =
        serde_json::from_str(&req.json_content).map_err(|e| AppError::Json(e.to_string()))?;
    Ok(Json(pair_alerts(raw_alerts)))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CalculateKpisRequest {
    alerts: Vec<ProcessedAlert>,
    incidents: Vec<Incident>,
}

pub async fn calculate_kpis_handler(Json(req): Json<CalculateKpisRequest>) -> Json<KpiMetrics> {
    Json(calculate_kpis(&req.alerts, &req.incidents))
}

pub async fn health_handler() -> &'static str {
    "ok"
}

pub fn create_router() -> Router {
    Router::new()
        .route("/api/health", get(health_handler))
        .route("/api/process-alerts", post(process_alerts_handler))
        .route("/api/calculate-kpis", post(calculate_kpis_handler))
        .layer(DefaultBodyLimit::max(50 * 1024 * 1024))
}

pub enum AppError {
    Json(String),
}

impl IntoResponse for AppError {
    fn into_response(self) -> axum::response::Response {
        let (status, message) = match self {
            AppError::Json(msg) => (StatusCode::BAD_REQUEST, msg),
        };
        (status, Json(serde_json::json!({ "error": message }))).into_response()
    }
}
