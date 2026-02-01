import React from 'react';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200 mt-12">
      <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        <div className="md:flex md:items-center md:justify-between">
          <div className="flex justify-center md:justify-start">
            <p className="text-base text-gray-500">
              &copy; {new Date().getFullYear()} CyberShield. All rights reserved.
            </p>
          </div>
          <div className="mt-4 md:mt-0">
            <p className="text-center text-sm text-gray-500">
              For educational purposes only. Not a substitute for professional security tools.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
