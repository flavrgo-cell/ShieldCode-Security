"use client";

import React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export interface AnalyticsPoint {
  time: string;
  apiCalls: number;
  errors: number;
}

interface DeveloperAnalyticsChartProps {
  data: AnalyticsPoint[];
  isDark: boolean;
  legendCalls: string;
  legendErrors: string;
}

/**
 * Dynamically imported Recharts area chart for the Developer Analytics panel.
 */
export function DeveloperAnalyticsChart({
  data,
  isDark,
  legendCalls,
  legendErrors,
}: DeveloperAnalyticsChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart
        data={data}
        margin={{ top: 10, right: 12, left: -12, bottom: 0 }}
      >
        <defs>
          <linearGradient
            id="tealCallsGradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="5%" stopColor="#0d9488" stopOpacity={0.42} />
            <stop offset="95%" stopColor="#14b8a6" stopOpacity={0.02} />
          </linearGradient>
          <linearGradient
            id="cyanErrorsGradient"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
            <stop offset="95%" stopColor="#22d3ee" stopOpacity={0.04} />
          </linearGradient>
        </defs>

        <CartesianGrid
          strokeDasharray="3 3"
          stroke={isDark ? "#133c48" : "#ccfbf1"}
          vertical={false}
        />
        <XAxis
          dataKey="time"
          tick={{
            fontSize: 12,
            fill: isDark ? "#94b8be" : "#47656b",
            fontWeight: 600,
          }}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          tick={{
            fontSize: 12,
            fill: isDark ? "#94b8be" : "#47656b",
            fontWeight: 600,
          }}
          axisLine={false}
          tickLine={false}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: "#042f2e",
            borderColor: "#14b8a6",
            borderRadius: "16px",
            color: "#f0fdfa",
            fontSize: "12px",
            fontWeight: 700,
          }}
          itemStyle={{ color: "#99f6e4" }}
          labelStyle={{ color: "#5eead4", marginBottom: "4px" }}
        />
        <Area
          type="monotone"
          dataKey="apiCalls"
          name={legendCalls}
          stroke="#0d9488"
          strokeWidth={2.5}
          fillOpacity={1}
          fill="url(#tealCallsGradient)"
        />
        <Area
          type="monotone"
          dataKey="errors"
          name={legendErrors}
          stroke="#06b6d4"
          strokeWidth={2.5}
          strokeDasharray="4 3"
          fillOpacity={1}
          fill="url(#cyanErrorsGradient)"
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
