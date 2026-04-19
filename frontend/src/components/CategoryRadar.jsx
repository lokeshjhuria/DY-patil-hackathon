import React from "react";
import {
  Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer,
} from "recharts";

export default function CategoryRadar({ categories }) {
  const data = [
    { cat: "Frontend", score: categories.frontend ?? 0 },
    { cat: "Backend", score: categories.backend ?? 0 },
    { cat: "Problem Solving", score: categories.problem_solving ?? 0 },
    { cat: "System Design", score: categories.system_design ?? 0 },
  ];
  return (
    <div className="h-[260px]" data-testid="category-radar">
      <ResponsiveContainer>
        <RadarChart data={data} outerRadius="62%" margin={{ top: 10, right: 60, bottom: 10, left: 60 }}>
          <PolarGrid stroke="rgba(255,255,255,0.08)" />
          <PolarAngleAxis dataKey="cat" tick={{ fill: "rgba(255,255,255,0.6)", fontSize: 11, fontFamily: "JetBrains Mono" }} />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            dataKey="score"
            stroke="rgb(255,255,255)"
            fill="rgb(255,255,255)"
            fillOpacity={0.1}
            strokeWidth={1.5}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
