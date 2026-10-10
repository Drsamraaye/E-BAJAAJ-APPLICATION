// Unit tests for server-side routing: OSRM success, bad responses, network failure fallback.
import { describe, expect, it } from "vitest";
import { estimateRoute, getRoute, haversineMeters } from "./routing";

const A = { lat: 9.35, lng: 42.8 };
const B = { lat: 9.36, lng: 42.81 };

function fakeFetch(body: unknown, ok = true): typeof fetch {
  return (async () => ({ ok, json: async () => body })) as unknown as typeof fetch;
}

describe("routing", () => {
  it("computes straight-line distance", () => {
    // 0.01 degrees of latitude is about 1112 m
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 0.01, lng: 0 })).toBeGreaterThan(1100);
    expect(haversineMeters({ lat: 0, lng: 0 }, { lat: 0.01, lng: 0 })).toBeLessThan(1125);
  });

  it("uses the road result when the routing service answers", async () => {
    const r = await getRoute(A, B, {
      baseUrl: "http://osrm.test",
      fetchImpl: fakeFetch({ code: "Ok", routes: [{ distance: 2345.6, duration: 321.2 }] }),
    });
    expect(r).toEqual({ distanceMeters: 2346, durationSeconds: 321, source: "road" });
  });

  it("falls back to an estimate when the service returns an error status", async () => {
    const r = await getRoute(A, B, { baseUrl: "http://osrm.test", fetchImpl: fakeFetch({}, false) });
    expect(r.source).toBe("estimate");
  });

  it("falls back when no route is found", async () => {
    const r = await getRoute(A, B, { fetchImpl: fakeFetch({ code: "NoRoute", routes: [] }) });
    expect(r.source).toBe("estimate");
  });

  it("falls back when the network request throws", async () => {
    const failing = (async () => {
      throw new Error("network down");
    }) as unknown as typeof fetch;
    const r = await getRoute(A, B, { fetchImpl: failing });
    expect(r.source).toBe("estimate");
    expect(r).toEqual(estimateRoute(A, B));
  });
});
