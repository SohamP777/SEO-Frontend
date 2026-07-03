import React from 'react';
import { FaRocket } from 'react-icons/fa';

interface CTAProps {
  onScrollToPricing: () => void;
}

const CTA: React.FC<CTAProps> = ({ onScrollToPricing }) => {
  return (
    <section id="cta" className="py-32 bg-gradient-to-br from-gray-900 to-gray-950">
      <div className="container mx-auto px-4 text-center">
        <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold mb-6">
          Ready to Automate Your SEO Success?
        </h2>
        <p className="text-xl md:text-2xl text-gray-300 max-w-3xl mx-auto mb-12">
          Join thousands of businesses boosting their rankings with AI-powered automation
        </p>
        <button
          onClick={onScrollToPricing}
          className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-bold py-4 px-8 rounded-xl text-lg md:text-xl flex items-center gap-3 mx-auto transition-all duration-300 hover:scale-105 hover:shadow-2xl hover:shadow-blue-500/30"
        >
          <FaRocket className="text-xl" />
          SEE PRICING PLANS
        </button>
      </div>
    </section>
  );
};

export default CTA;