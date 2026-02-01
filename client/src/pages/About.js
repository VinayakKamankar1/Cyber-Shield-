import React from 'react';

const About = () => {
  return (
    <div className="space-y-8">
      <div className="bg-white p-8 rounded-lg shadow-md">
        <h1 className="text-3xl font-bold text-gray-900">About</h1>
        <p className="mt-2 text-gray-600">
          CyberShield is a URL security analyzer UI that demonstrates how to present threat signals and risk scoring
          in a clean dashboard.
        </p>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold text-gray-900">How it works</h2>
        <div className="mt-3 space-y-2 text-gray-700">
          <p>
            You submit a URL from the dashboard. The backend validates the input and returns a structured analysis payload.
          </p>
          <p>
            The frontend renders the report, including scores, checks, and a threat chart.
          </p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-lg shadow-md">
        <h2 className="text-xl font-semibold text-gray-900">Security disclaimer</h2>
        <div className="mt-3 space-y-2 text-gray-700">
          <p>
            No automated scanner guarantees safety. Always verify domains, use least privilege, and avoid entering credentials
            on untrusted pages.
          </p>
        </div>
      </div>
    </div>
  );
};

export default About;
