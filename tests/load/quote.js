import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  scenarios: {
    baseline: { executor: 'constant-vus', vus: 1, duration: '10s', gracefulStop: '1s' },
    concurrent: {
      executor: 'constant-vus',
      vus: 12,
      duration: '15s',
      startTime: '12s',
      gracefulStop: '1s',
    },
  },
  thresholds: {
    'http_req_duration{scenario:baseline}': ['p(95)<250'],
    'http_req_duration{scenario:concurrent}': ['p(95)<500'],
    'http_req_failed{scenario:baseline}': ['rate<0.01'],
    'http_req_failed{scenario:concurrent}': ['rate<0.01'],
    'checks{scenario:baseline}': ['rate==1'],
    'checks{scenario:concurrent}': ['rate==1'],
    'http_reqs{scenario:baseline}': ['count>=25'],
    'http_reqs{scenario:concurrent}': ['count>=350'],
  },
};

export default function () {
  const response = http.post(__ENV.QUOTE_URL, __ENV.QUOTE_PAYLOAD, {
    headers: {
      apikey: __ENV.PUBLIC_KEY,
      Authorization: `Bearer ${__ENV.ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    timeout: '2s',
  });
  check(response, {
    '200 y total S/240 en 2 días': (r) =>
      r.status === 200 && r.json('total') === 240 && r.json('dias') === 2,
  });
  sleep(0.2);
}
