const { pool } = require('../config/db');

/**
 * Find approved, active recyclers matching city, pincode, service area, and categories.
 * Never returns PENDING or REJECTED recyclers.
 */
async function findMatchingRecyclers({ city = '', pincode = '', categoryIds = [], search = '' }) {
  const params = [];
  let whereClauses = [`rp.approval_status = 'APPROVED'`, `u.is_active = TRUE`];

  if (search && search.trim()) {
    const like = `%${search.trim()}%`;
    whereClauses.push(
      `(rp.organization_name LIKE ? OR rp.city LIKE ? OR rp.pincode LIKE ? OR rp.service_area LIKE ?)`
    );
    params.push(like, like, like, like);
  }

  const sql = `
    SELECT
      rp.id,
      rp.user_id,
      rp.organization_name,
      rp.license_number,
      rp.contact_person,
      rp.contact_phone,
      rp.contact_email,
      rp.service_address,
      rp.city,
      rp.pincode,
      rp.service_area,
      rp.service_radius_km,
      rp.latitude,
      rp.longitude,
      rp.description,
      rp.approval_status,
      rp.approved_at,
      GROUP_CONCAT(DISTINCT c.id ORDER BY c.id) AS category_ids,
      GROUP_CONCAT(DISTINCT c.name ORDER BY c.name SEPARATOR '||') AS category_names
    FROM recycler_profiles rp
    INNER JOIN users u ON u.id = rp.user_id
    LEFT JOIN recycler_categories rc ON rc.recycler_id = rp.id
    LEFT JOIN categories c ON c.id = rc.category_id AND c.is_active = TRUE
    WHERE ${whereClauses.join(' AND ')}
    GROUP BY rp.id
    ORDER BY rp.organization_name ASC
  `;

  const [rows] = await pool.query(sql, params);

  const normalizedCity = city.trim().toLowerCase();
  const normalizedPincode = pincode.trim();
  const requestedCats = Array.isArray(categoryIds)
    ? categoryIds.map((id) => Number(id)).filter((n) => !Number.isNaN(n))
    : [];

  const enriched = rows.map((row) => {
    const acceptedCategoryIds = row.category_ids
      ? String(row.category_ids)
          .split(',')
          .map((n) => Number(n))
      : [];
    const acceptedCategoryNames = row.category_names
      ? String(row.category_names).split('||')
      : [];

    let score = 0;
    const matchReasons = [];

    if (normalizedPincode && row.pincode === normalizedPincode) {
      score += 45;
      matchReasons.push('Exact pincode match');
    } else if (
      normalizedPincode &&
      row.pincode &&
      row.pincode.slice(0, 3) === normalizedPincode.slice(0, 3)
    ) {
      score += 25;
      matchReasons.push('Nearby pincode zone');
    }

    if (normalizedCity && row.city && row.city.toLowerCase() === normalizedCity) {
      score += 35;
      matchReasons.push('City match');
    } else if (
      normalizedCity &&
      row.service_area &&
      row.service_area.toLowerCase().includes(normalizedCity)
    ) {
      score += 20;
      matchReasons.push('Covered in service area');
    }

    let matchedCategoryCount = 0;
    if (requestedCats.length > 0) {
      matchedCategoryCount = requestedCats.filter((id) => acceptedCategoryIds.includes(id)).length;
      if (matchedCategoryCount === requestedCats.length) {
        score += 30;
        matchReasons.push('Accepts all item categories');
      } else if (matchedCategoryCount > 0) {
        score += Math.round((matchedCategoryCount / requestedCats.length) * 20);
        matchReasons.push(`Accepts ${matchedCategoryCount}/${requestedCats.length} categories`);
      }
    }

    // Filter strictly if categoryIds were explicitly supplied as a hard filter and 0 match when city/pincode also mismatch
    const supportsAllRequestedCategories =
      requestedCats.length === 0 || matchedCategoryCount === requestedCats.length;

    return {
      id: row.id,
      user_id: row.user_id,
      organization_name: row.organization_name,
      license_number: row.license_number,
      contact_person: row.contact_person,
      contact_phone: row.contact_phone,
      contact_email: row.contact_email,
      service_address: row.service_address,
      city: row.city,
      pincode: row.pincode,
      service_area: row.service_area,
      service_radius_km: row.service_radius_km,
      latitude: row.latitude,
      longitude: row.longitude,
      description: row.description,
      approval_status: row.approval_status,
      accepted_categories: acceptedCategoryIds.map((id, idx) => ({
        id,
        name: acceptedCategoryNames[idx] || '',
      })),
      match_score: score,
      match_reasons: matchReasons,
      supports_all_categories: supportsAllRequestedCategories,
    };
  });

  // Sort by match_score desc if criteria were provided
  if (normalizedCity || normalizedPincode || requestedCats.length > 0) {
    enriched.sort((a, b) => b.match_score - a.match_score);
  }

  return enriched;
}

module.exports = { findMatchingRecyclers };
