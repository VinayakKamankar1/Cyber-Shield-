import React from 'react';
import { ShieldCheckIcon, ChartBarIcon, ClockIcon, ServerIcon } from '@heroicons/react/24/outline';

const FeatureCard = ({ icon: Icon, title, description }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md border border-gray-100">
      <div className="flex items-start">
        <div className="p-2 rounded-md bg-blue-50">
          <Icon className="h-6 w-6 text-blue-600" />
        </div>
        <div className="ml-4">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          <p className="mt-1 text-sm text-gray-600">{description}</p>
        </div>
      </div>
    </div>
  );
};

const Features = () => {
  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900">Features</h1>
        <p className="mt-2 text-gray-600">
          CyberShield helps you quickly assess a URL for common risk indicators and provides a clear dashboard-style report.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <FeatureCard
          icon={ShieldCheckIcon}
          title="Risk Scoring"
          description="Get phishing, malware, and suspicious-content scores (0–100) with an overall recommendation."
        />
        <FeatureCard
          icon={ChartBarIcon}
          title="Visual Threat Charts"
          description="View threat levels in an easy-to-understand bar chart and summary cards."
        />
        <FeatureCard
          icon={ClockIcon}
          title="Scan History"
          description="Every scan is saved locally so you can review previous results and compare trends."
        />
        <FeatureCard
          icon={ServerIcon}
          title="Backend Processing"
          description="The backend validates URLs and generates results, keeping the UI fast and responsive."
        />
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold text-gray-900">Important Notes</h2>
        <div className="mt-3 space-y-2 text-gray-700">
          <p>
            This project is designed for security awareness and education. For production-grade detection,
            integrate multiple threat-intel providers and maintain updated allow/deny lists.
          </p>
          <p>
            Always treat unknown links as suspicious, especially those requesting credentials or downloads.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Features;
