import http from 'k6/http';
import { check, sleep } from 'k6';
import { Counter, Trend } from 'k6/metrics';

// --- Config -----------------------------------------------------------------
// From inside the k6 Docker container, "localhost" is the container itself, so
// reach the host machine via host.docker.internal (Docker Desktop on macOS).
// Override with: -e BASE_URL=http://host.docker.internal:3020
const BASE_URL = __ENV.BASE_URL || 'http://host.docker.internal:3020';

// --- Custom metrics ---------------------------------------------------------
const publishLatency = new Trend('publish_latency', true); // ms, time-to-confirm
const queuedOk = new Counter('queued_ok'); // count of {status:"queued"} replies

// --- Load profile -----------------------------------------------------------
export const options = {
  scenarios: {
    // 100 concurrent users hammering the endpoint for 30s.
    hundred_users: {
      executor: 'constant-vus',
      vus: 150,
      duration: '30s',
    },
    // Want a ramp instead? Comment out the block above and use this:
    // ramp_users: {
    //   executor: 'ramping-vus',
    //   startVUs: 0,
    //   stages: [
    //     { duration: '10s', target: 100 }, // ramp up to 100
    //     { duration: '30s', target: 100 }, // hold at 100
    //     { duration: '10s', target: 0 },   // ramp down
    //   ],
    // },
  },
  // Pass/fail criteria for the whole run.
  thresholds: {
    http_req_failed: ['rate<0.01'], // <1% of requests may fail
    http_req_duration: ['p(95)<500', 'p(99)<1000'], // 95% under 500ms, 99% under 1s
    queued_ok: ['count>0'],
  },
};

// --- Virtual user code (runs in a loop per VU) ------------------------------
export default function () {
  // Unique-ish payload per request so messages are distinct.
  const payload = JSON.stringify({
    bookId: `book-${__VU}-${__ITER}`,
    title: `Load Test Book ${__VU}`,
    quantity: 1, // must be an int >= 1
    buyerId: `buyer-${__VU}`,
  });

  const params = { headers: { 'Content-Type': 'application/json' } };

  const res = http.post(`${BASE_URL}/books/buy`, payload, params);

  publishLatency.add(res.timings.duration);

  const ok = check(res, {
    'status is 201': (r) => r.status === 201,
    'body is queued': (r) => {
      try {
        return JSON.parse(r.body).status === 'queued';
      } catch {
        return false;
      }
    },
  });

  if (ok) queuedOk.add(1);

  // Small pause so each VU behaves like a user, not an infinite tight loop.
  // Set to 0 for maximum throughput / stress testing.
  sleep(0);
}
