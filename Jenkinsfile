pipeline {
  agent any
  options { disableConcurrentBuilds(); timestamps(); timeout(time: 15, unit: 'MINUTES') }
  environment { APP_VERSION = "build-${BUILD_NUMBER}" }
  stages {
    stage('Checkout') { steps { checkout scm } }
    stage('Install') { steps { sh 'npm ci' } }
    stage('Validate') { steps { sh 'npm run check' } }
    stage('Design system') { steps { sh 'npm run astryx -- doctor --built frontend' } }
    stage('Test') { steps { sh 'npm test' } }
    stage('Build') { steps { sh 'docker compose -p careflow build' } }
    stage('Deploy') { steps { sh 'docker compose -p careflow up -d --wait' } }
    stage('Smoke test') { steps { sh 'docker compose -p careflow exec -T hospital npm run smoke' } }
  }
  post {
    always { sh 'docker compose -p careflow ps || true' }
    failure { sh 'docker compose -p careflow logs --tail=100 --no-color || true' }
  }
}
