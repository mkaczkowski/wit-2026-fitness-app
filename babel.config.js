module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Inlines Drizzle `.sql` migration files into the JS bundle so they ship
    // with the app instead of being resolved at runtime.
    plugins: [['babel-plugin-inline-import', { extensions: ['.sql'] }]],
  };
};
