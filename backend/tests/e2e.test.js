const assert = require('assert');
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../.env') });
const app = require('../server');
const { pool } = require('../config/db');

async function request(baseUrl, method, urlPath, { token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, data: json };
}

async function runTests() {
  const server = app.listen(0);
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api`;
  let passed = 0;

  function pass(label) {
    passed += 1;
    console.log(`  [PASS] ${label}`);
  }

  try {
    console.log('\nRunning EcoCycle End-to-End API & MySQL Workflow Tests...\n');

    // 0. Health check
    const health = await request(baseUrl, 'GET', '/health');
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.data.database, 'connected');
    pass('Health endpoint confirms MySQL connectivity');

    // 1. Invalid login & unauthorized access checks
    const badLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: 'aarav@ecocycle.demo', password: 'WrongPassword!' },
    });
    assert.strictEqual(badLogin.status, 401);
    pass('Invalid login returns 401');

    const unauth = await request(baseUrl, 'GET', '/requests/my');
    assert.strictEqual(unauth.status, 401);
    pass('Unauthenticated request to protected route returns 401');

    // 2. User registers and logs in + duplicate email prevention
    const uniqueEmail = `testuser_${Date.now()}@ecocycle.test`;
    const regUser = await request(baseUrl, 'POST', '/auth/register', {
      body: {
        full_name: 'Test Citizen',
        email: uniqueEmail,
        password: 'TestPassword123!',
        phone: '+91-9800112233',
        address: '100 Residency Road',
        city: 'Bengaluru',
        pincode: '560001',
        role: 'USER',
      },
    });
    assert.strictEqual(regUser.status, 201);
    assert(regUser.data.token);
    pass('User registration succeeds and issues JWT');

    const dupUser = await request(baseUrl, 'POST', '/auth/register', {
      body: {
        full_name: 'Duplicate Citizen',
        email: uniqueEmail,
        password: 'TestPassword123!',
        role: 'USER',
      },
    });
    assert.strictEqual(dupUser.status, 409);
    pass('Duplicate email registration prevented with 409');

    const loginUser = await request(baseUrl, 'POST', '/auth/login', {
      body: { email: uniqueEmail, password: 'TestPassword123!' },
    });
    assert.strictEqual(loginUser.status, 200);
    const userToken = loginUser.data.token;
    pass('Registered user logs in successfully');

    // 3. Unauthorized RBAC check (USER trying admin endpoint)
    const userToAdmin = await request(baseUrl, 'GET', '/admin/dashboard', { token: userToken });
    assert.strictEqual(userToAdmin.status, 403);
    pass('Role-based access control blocks USER from ADMIN routes (403)');

    // 4. Register new Recycler -> must remain PENDING and blocked from managing requests & excluded from public search
    const recEmail = `testrecycler_${Date.now()}@ecocycle.test`;
    const regRec = await request(baseUrl, 'POST', '/auth/register', {
      body: {
        full_name: 'Test Recycler Owner',
        email: recEmail,
        password: 'RecPassword123!',
        phone: '+91-8099887766',
        city: 'Bengaluru',
        pincode: '560001',
        role: 'RECYCLER',
        organization_name: 'Apex Circular Electronics',
        license_number: 'KSPCB-TEST-999',
        service_address: 'Plot 55, Whitefield',
        service_area: 'Bengaluru, Whitefield, Indiranagar',
        service_radius_km: 30,
        category_ids: [1, 2, 3],
      },
    });
    assert.strictEqual(regRec.status, 201);
    assert.strictEqual(regRec.data.recyclerProfile.approval_status, 'PENDING');
    const pendingRecToken = regRec.data.token;
    const newRecyclerId = regRec.data.recyclerProfile.id;
    pass('New recycler registration starts with PENDING approval status');

    const pendingBlocked = await request(baseUrl, 'GET', '/recycler/requests', {
      token: pendingRecToken,
    });
    assert.strictEqual(pendingBlocked.status, 403);
    pass('Pending recycler is blocked from managing requests (403)');

    const publicRecyclersBefore = await request(baseUrl, 'GET', '/recyclers?city=Bengaluru');
    assert.strictEqual(publicRecyclersBefore.status, 200);
    assert(
      !publicRecyclersBefore.data.recyclers.some((r) => r.id === newRecyclerId),
      'Unapproved recycler must not appear in eligible partners'
    );
    pass('Unapproved recycler excluded from eligible partner search');

    // 5. User submits multi-item e-waste request
    const createReq = await request(baseUrl, 'POST', '/requests', {
      token: userToken,
      body: {
        pickup_address: '100 Residency Road',
        city: 'Bengaluru',
        pincode: '560001',
        preferred_pickup_date: '2026-12-28',
        additional_notes: 'Ring bell at main gate',
        items: [
          {
            category_id: 2,
            item_name: 'HP EliteBook 840',
            quantity: 2,
            item_condition: 'NON_WORKING',
            estimated_weight_kg: 4.5,
          },
          {
            category_id: 3,
            item_name: 'APC UPS Battery',
            quantity: 1,
            item_condition: 'DAMAGED',
            estimated_weight_kg: 5.5,
          },
        ],
      },
    });
    assert.strictEqual(createReq.status, 201);
    assert.strictEqual(createReq.data.request.status, 'SUBMITTED');
    assert.strictEqual(Number(createReq.data.request.total_estimated_weight_kg), 10);
    const requestId = createReq.data.request.id;
    pass('User submits multi-item e-waste request (SUBMITTED, 10 kg)');

    // 6. Admin logs in, records baseline stats, approves new recycler, and assigns request
    const adminLogin = await request(baseUrl, 'POST', '/auth/login', {
      body: {
        email: process.env.ADMIN_SEED_EMAIL,
        password: process.env.ADMIN_SEED_PASSWORD,
      },
    });
    assert.strictEqual(adminLogin.status, 200);
    const adminToken = adminLogin.data.token;
    pass('Seeded development ADMIN logs in');

    const adminDashBefore = await request(baseUrl, 'GET', '/admin/dashboard', { token: adminToken });
    const completedBefore = adminDashBefore.data.stats.completedCollections;
    const collectedBefore = adminDashBefore.data.stats.totalCollectedKg;

    const approveRec = await request(baseUrl, 'PATCH', `/admin/recyclers/${newRecyclerId}/approval`, {
      token: adminToken,
      body: {
        approval_status: 'APPROVED',
        approval_remarks: 'Compliance verified in E2E test',
      },
    });
    assert.strictEqual(approveRec.status, 200);
    assert.strictEqual(approveRec.data.recycler.approval_status, 'APPROVED');
    pass('Admin approves pending recycler');

    const assignReq = await request(baseUrl, 'PATCH', `/admin/requests/${requestId}/assign`, {
      token: adminToken,
      body: {
        recycler_id: newRecyclerId,
        remarks: 'Assigned to newly approved Apex Circular Electronics',
      },
    });
    assert.strictEqual(assignReq.status, 200);
    assert.strictEqual(assignReq.data.request.status, 'ASSIGNED');
    pass('Admin assigns eligible approved recycler to request (ASSIGNED)');

    // 7. Recycler accepts request
    const acceptReq = await request(baseUrl, 'PATCH', `/recycler/requests/${requestId}/decision`, {
      token: pendingRecToken,
      body: { decision: 'ACCEPT', remarks: 'Ready for pickup' },
    });
    assert.strictEqual(acceptReq.status, 200);
    assert.strictEqual(acceptReq.data.request.status, 'ACCEPTED');
    pass('Approved recycler accepts assigned request (ACCEPTED)');

    // 8. Recycler proposes pickup schedule -> User sees and confirms schedule
    const proposePickup = await request(baseUrl, 'POST', '/pickups', {
      token: pendingRecToken,
      body: {
        request_id: requestId,
        proposed_date: '2026-12-28',
        proposed_time_slot: '10:00 AM - 12:00 PM',
        collector_name: 'Kiran Shetty',
        collector_phone: '+91-9900887766',
        vehicle_number: 'KA-03-EC-1010',
      },
    });
    assert.strictEqual(proposePickup.status, 201);
    const scheduleId = proposePickup.data.schedule.id;
    pass('Recycler proposes pickup schedule (SCHEDULED)');

    const userSeesReq = await request(baseUrl, 'GET', `/requests/${requestId}`, { token: userToken });
    assert.strictEqual(userSeesReq.status, 200);
    assert.strictEqual(userSeesReq.data.request.status, 'SCHEDULED');
    assert.strictEqual(userSeesReq.data.request.pickup_schedule.id, scheduleId);
    pass('User views proposed pickup schedule on request');

    const userConfirms = await request(baseUrl, 'PATCH', `/pickups/${scheduleId}`, {
      token: userToken,
      body: { schedule_status: 'CONFIRMED' },
    });
    assert.strictEqual(userConfirms.status, 200);
    assert.strictEqual(userConfirms.data.schedule.schedule_status, 'CONFIRMED');
    pass('User confirms pickup schedule slot');

    // 9. Recycler marks material as collected
    const markCollected = await request(baseUrl, 'PATCH', `/pickups/${scheduleId}`, {
      token: pendingRecToken,
      body: { schedule_status: 'COLLECTED', notes: 'Picked up safely' },
    });
    assert.strictEqual(markCollected.status, 200);
    pass('Recycler marks pickup as COLLECTED');

    // 10. Invalid recycling weight check + valid recycling record -> COMPLETED
    const badWeights = await request(baseUrl, 'POST', '/recycling/records', {
      token: pendingRecToken,
      body: {
        request_id: requestId,
        received_weight_kg: 10,
        reusable_weight_kg: 5,
        recycled_weight_kg: 6,
        safe_disposal_weight_kg: 1,
      },
    });
    assert.strictEqual(badWeights.status, 400);
    pass('Invalid material breakdown exceeding received weight rejected (400)');

    const recordRes = await request(baseUrl, 'POST', '/recycling/records', {
      token: pendingRecToken,
      body: {
        request_id: requestId,
        received_weight_kg: 10.2,
        reusable_weight_kg: 2.0,
        recycled_weight_kg: 7.0,
        safe_disposal_weight_kg: 1.2,
        processing_notes: 'Recovered aluminum & copper; neutralized battery cells.',
      },
    });
    assert.strictEqual(recordRes.status, 201);
    assert(recordRes.data.pointsAwarded > 0);
    pass('Recycler logs received/processed weights, completes request, and awards Green Points');

    // 11. User views completed collection & history
    const completedReq = await request(baseUrl, 'GET', `/requests/${requestId}`, { token: userToken });
    assert.strictEqual(completedReq.status, 200);
    assert.strictEqual(completedReq.data.request.status, 'COMPLETED');
    assert.strictEqual(Number(completedReq.data.request.recycling_record.received_weight_kg), 10.2);
    assert(completedReq.data.request.history.length >= 6);
    pass('User views completed collection, breakdown, and full audit timeline');

    // 12. Admin dashboard reflects updated statistics
    const adminDashAfter = await request(baseUrl, 'GET', '/admin/dashboard', { token: adminToken });
    assert.strictEqual(adminDashAfter.data.stats.completedCollections, completedBefore + 1);
    assert.strictEqual(
      Number(adminDashAfter.data.stats.totalCollectedKg.toFixed(2)),
      Number((collectedBefore + 10.2).toFixed(2))
    );
    pass('Admin dashboard statistics reflect completed collection & weight');

    // 13. Test request rejection + reassignment + cancellation
    const cancelableReq = await request(baseUrl, 'POST', '/requests', {
      token: userToken,
      body: {
        pickup_address: '100 Residency Road',
        city: 'Bengaluru',
        pincode: '560001',
        preferred_pickup_date: '2026-12-30',
        assigned_recycler_id: newRecyclerId,
        items: [
          {
            category_id: 1,
            item_name: 'Old Smartphone',
            quantity: 1,
            item_condition: 'DAMAGED',
            estimated_weight_kg: 0.3,
          },
        ],
      },
    });
    const req2Id = cancelableReq.data.request.id;

    const rejectRes = await request(baseUrl, 'PATCH', `/recycler/requests/${req2Id}/decision`, {
      token: pendingRecToken,
      body: { decision: 'REJECT', remarks: 'Schedule full' },
    });
    assert.strictEqual(rejectRes.status, 200);
    assert.strictEqual(rejectRes.data.request.status, 'REJECTED');
    pass('Recycler rejection transitions request to REJECTED');

    // Reassign by admin -> then user cancels
    const reassignRes = await request(baseUrl, 'PATCH', `/admin/requests/${req2Id}/assign`, {
      token: adminToken,
      body: { recycler_id: 1, remarks: 'Reassigned to GreenLoop' },
    });
    assert.strictEqual(reassignRes.status, 200);
    assert.strictEqual(reassignRes.data.request.status, 'ASSIGNED');
    pass('Admin reassigns rejected request to another approved recycler');

    const cancelRes = await request(baseUrl, 'PATCH', `/requests/${req2Id}/cancel`, {
      token: userToken,
      body: { remarks: 'Changed mind' },
    });
    assert.strictEqual(cancelRes.status, 200);
    assert.strictEqual(cancelRes.data.request.status, 'CANCELLED');
    pass('User cancels eligible request (CANCELLED)');

    const invalidCancelCompleted = await request(baseUrl, 'PATCH', `/requests/${requestId}/cancel`, {
      token: userToken,
      body: { remarks: 'Should fail' },
    });
    assert.strictEqual(invalidCancelCompleted.status, 400);
    pass('Backend rejects invalid transition from COMPLETED to CANCELLED (400)');

    console.log(`\nAll ${passed} E2E integration tests passed!\n`);
  } finally {
    server.close();
    await pool.end();
  }
}

runTests().catch((err) => {
  console.error('\n[FAIL] E2E Test Error:', err);
  process.exit(1);
});
