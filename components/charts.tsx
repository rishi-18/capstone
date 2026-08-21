"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

type TrendPoint = {
  date: string;
  attention: number;
  gaze: number;
  repetitive: number;
  confidence?: number;
};

export function TrendAreaChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="attentionFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#20345d" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#20345d" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="gazeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#87c8c1" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#87c8c1" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e7e7ef" />
          <XAxis dataKey="date" stroke="#7b8190" />
          <YAxis stroke="#7b8190" />
          <Tooltip />
          <Area type="monotone" dataKey="attention" stroke="#20345d" fill="url(#attentionFill)" strokeWidth={3} />
          <Area type="monotone" dataKey="gaze" stroke="#87c8c1" fill="url(#gazeFill)" strokeWidth={3} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ProgressLineChart({ data }: { data: TrendPoint[] }) {
  return (
    <div className="h-80 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#ece9df" />
          <XAxis dataKey="date" stroke="#7b8190" />
          <YAxis stroke="#7b8190" />
          <Tooltip />
          <Legend />
          <Line type="monotone" dataKey="attention" stroke="#20345d" strokeWidth={3} dot={{ r: 4 }} />
          <Line type="monotone" dataKey="gaze" stroke="#87c8c1" strokeWidth={3} dot={{ r: 4 }} />
          <Line type="monotone" dataKey="repetitive" stroke="#e2a7a2" strokeWidth={3} dot={{ r: 4 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
