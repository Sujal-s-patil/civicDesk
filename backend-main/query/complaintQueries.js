import db from "../db/sql.js";

export async function getAllComplaints() {
  const [rows] = await db.query(
    `SELECT * FROM complaints;`
  );
  return rows;
}

export async function createComplaint(data) {
  const {
    complainant_name, citizen_id, crime_type, crime_description,
    crime_location, city, state, crime_date, status, reported_severity
  } = data;

  const [result] = await db.query(
    `INSERT INTO complaints
      (complainant_name, citizen_id, crime_type, crime_description, crime_location, city, state, crime_date, status,reported_severity)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [complainant_name, citizen_id, crime_type, crime_description, crime_location ?? null, city ?? null, state ?? null, crime_date, status ?? 'Pending', reported_severity]
  );
  return result.insertId;
}

export async function getComplaintById(id) {
  const [rows] = await db.query(`SELECT * FROM complaints WHERE id = ?`, [id]);
  return rows[0] ?? null;
}

export async function getComplaintsByCitizenId(citizenId) {
  const [rows] = await db.query(
    `SELECT * FROM complaints WHERE citizen_id = ? ORDER BY id DESC`,
    [citizenId]
  );
  return rows;
}

export async function updateComplaintStatus(complaint_id, status) {
  const [result] = await db.query(
    `UPDATE complaints SET status = ? WHERE id = ?`,
    [status, complaint_id]
  );
  return result.affectedRows;
}

export async function updateComplaintSeverity(complaint_id, assigned_severity) {
  const [result] = await db.query(
    `UPDATE complaints SET assigned_severity = ? WHERE id = ?`,
    [assigned_severity, complaint_id]);
  return result.affectedRows;
}

export async function addComplaintComment(complaint_id, police_id, comment) {
  const [result] = await db.query(
    `INSERT INTO complaint_comments (complaint_id, police_id, comment) VALUES (?,?,?)`,
    [complaint_id, police_id, comment]
  );
  return result.insertId;
}

export async function getCommentsByComplaintId(complaint_id) {
  const [rows] = await db.query(
    `SELECT id, police_id, comment, created_at FROM complaint_comments WHERE complaint_id = ?`,
    [complaint_id]
  );
  return rows;
}