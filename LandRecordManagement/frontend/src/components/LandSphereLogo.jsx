import React from "react";

export default function LandSphereLogo({ height = "60px", style = {} }) {
  return (
    <img 
      src="/logo_white.png" 
      alt="LandSphere Logo" 
      style={{ 
        height, 
        display: "block", 
        objectFit: "contain", 
        transition: "all 0.3s ease",
        ...style 
      }} 
    />
  );
}


