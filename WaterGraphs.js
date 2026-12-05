
"use client";

import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { ref, onValue, query, orderByKey } from "firebase/database";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from "recharts";

export default function WaterGraphs() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const historyQuery = query(
      ref(db, "cuaca/history"),
      orderByKey()
    );

    const unsubscribe = onValue(
      historyQuery,
      (snapshot) => {
        const result = [];
        let index = 0;

        // Mengikuti urutan key Firebase
        snapshot.forEach((child) => {
          const item = child.val();

          const distanceMeter = Number(item.jarak_meter);
          const distanceCm = Number(item.jarak_cm);
          const salinity = Number(item.salinitas_psu);
          const temperature = Number(item.suhu);

          const distance = Number.isFinite(distanceMeter)
            ? distanceMeter
            : Number.isFinite(distanceCm)
              ? distanceCm / 100
              : null;

          index++;

          result.push({
            id: child.key,
            label: `Data ${index}`,

            distance:
              distance !== null && distance >= 0
                ? Number(distance.toFixed(3))
                : null,

            salinity:
              Number.isFinite(salinity) && salinity >= 0
                ? Number(salinity.toFixed(2))
                : null,

            temperature:
              Number.isFinite(temperature)
                ? Number(temperature.toFixed(2))
                : null
          });
        });

        setData(result);
        setLoading(false);
        setError("");
      },
      (err) => {
        console.error("Firebase Error:", err);
        setError(err.message || "Unable to load Firebase data");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const chartStyle = {
    backgroundColor: "#0f172a",
    border: "1px solid #334155",
    borderRadius: "10px",
    color: "#ffffff"
  };

  const axisStyle = {
    stroke: "#94a3b8",
    fontSize: 11
  };

  const validDistance = data.filter(
    item => item.distance !== null
  ).length;

  const validSalinity = data.filter(
    item => item.salinity !== null
  ).length;

  const validTemperature = data.filter(
    item => item.temperature !== null
  ).length;

  // Komponen grafik yang digunakan bersama
  function GraphCard({
    title,
    subtitle,
    color,
    dataKey,
    unit,
    total
  }) {
    const chartData = data.filter(
      item => item[dataKey] !== null
    );

    return (
      <div className="glass-card rounded-2xl p-6">

        <div className="flex items-center justify-between mb-5">
          <div>
            <h3
              className="text-lg font-bold"
              style={{ color }}
            >
              {title}
            </h3>

            <p className="text-sm text-slate-400 mt-1">
              {subtitle}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xl font-bold text-white font-mono-num">
              {total}
            </p>
            <p className="text-xs text-slate-500">
              Records
            </p>
          </div>
        </div>

        <div className="w-full h-[320px]">

          {chartData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-slate-500">
              No valid data available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={chartData}
                margin={{
                  top: 10,
                  right: 20,
                  left: 10,
                  bottom: 5
                }}
              >

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#334155"
                />

                <XAxis
                  dataKey="label"
                  {...axisStyle}
                  interval="preserveStartEnd"
                />

                <YAxis
                  {...axisStyle}
                  unit={unit}
                  domain={["auto", "auto"]}
                />

                <Tooltip
                  contentStyle={chartStyle}
                  labelStyle={{ color: "#94a3b8" }}
                  formatter={(value) => [
                    `${value} ${unit.trim()}`,
                    title
                  ]}
                />

                <Legend />

                <Line
                  type="monotone"
                  dataKey={dataKey}
                  name={`${title} (${unit.trim()})`}
                  stroke={color}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                  connectNulls={false}
                  isAnimationActive={false}
                />

              </LineChart>
            </ResponsiveContainer>
          )}

        </div>

        <div className="mt-4 pt-3 border-t border-slate-700/50 flex justify-between text-xs text-slate-400">
          <span>Firebase Realtime Database</span>
          <span>Live Updates</span>
        </div>

      </div>
    );
  }

  return (
    <section className="space-y-6">

      {/* HEADER */}
      <div className="border-b border-cyan-500/20 pb-4">
        <h2 className="text-xl sm:text-2xl font-bold text-cyan-300">
          Water Monitoring Analytics
        </h2>

        <p className="text-sm text-slate-400 mt-1">
          Historical and real-time water parameter measurements
        </p>
      </div>

      {/* STATUS */}
      <div className="glass-card rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">

        <div>
          <p className="text-sm text-slate-400">
            Total Firebase Records
          </p>

          <p className="text-2xl font-bold text-white font-mono-num">
            {data.length}
          </p>
        </div>

        <div className="flex items-center gap-2 text-emerald-400 text-sm">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          Real-time Monitoring
        </div>

      </div>

      {/* LOADING */}
      {loading && (
        <div className="glass-card rounded-xl p-6 text-center text-slate-400">
          Loading Firebase data...
        </div>
      )}

      {/* ERROR */}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-300 text-sm">
          Firebase Error: {error}
        </div>
      )}

      {/* THREE GRAPHS */}
      {!loading && !error && (
        <div className="grid grid-cols-1 gap-6">

          {/* DISTANCE */}
          <GraphCard
            title="Water Sensor Distance"
            subtitle="Distance measurement history"
            color="#22d3ee"
            dataKey="distance"
            unit="m"
            total={validDistance}
          />

          {/* SALINITY */}
          <GraphCard
            title="Water Salinity"
            subtitle="Salinity measurement history"
            color="#2dd4bf"
            dataKey="salinity"
            unit="PSU"
            total={validSalinity}
          />

          {/* TEMPERATURE */}
          <GraphCard
            title="Water Temperature"
            subtitle="Water temperature measurement history"
            color="#fbbf24"
            dataKey="temperature"
            unit="°C"
            total={validTemperature}
          />

        </div>
      )}

    </section>
  );
}
