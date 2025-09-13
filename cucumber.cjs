// cucumber.cjs
module.exports = {
  default: {
    import: ['test/features/step_definitions/**/*.js'],  // Changed from 'require' to 'import'
    format: ['progress'],
    paths: ['test/features/**/*.feature']
  }
};