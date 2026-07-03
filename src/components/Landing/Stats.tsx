import React from 'react';

const Stats: React.FC = () => {
  const stats = [
    { number: '5,000+', text: 'Websites Optimized' },
    { number: '98%', text: 'Client Satisfaction' },
    { number: '72%', text: 'Traffic Increase' },
    { number: '45s', text: 'Average Setup Time' },
  ];

  return (
    <section className="py-20 bg-gray-900/50 backdrop-blur-sm">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {stats.map((stat, index) => (
            <div 
              key={index}
              className="bg-gray-800/50 backdrop-blur-sm rounded-2xl p-8 border border-gray-700/50 hover:border-blue-500/50 transition-all duration-300 hover:scale-105"
            >
              <div className="text-4xl md:text-5xl font-bold text-blue-500 mb-4">
                {stat.number}
              </div>
              <div className="text-lg text-gray-300">
                {stat.text}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Stats;