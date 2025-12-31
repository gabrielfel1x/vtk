#!/usr/bin/env node

/**
 * Script de Teste - Verificação de Setup VTK WASM
 *
 * Verifica se o ambiente está configurado corretamente para rodar
 * os scripts VTK WebAssembly.
 */

import { existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

console.log('='.repeat(70));
console.log('TESTE DE SETUP VTK WASM');
console.log('='.repeat(70));
console.log();

let allTestsPassed = true;

// ============================================================================
// TESTE 1: Verificar Node.js
// ============================================================================

console.log('[1/5] Verificando versão do Node.js...');
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.split('.')[0].substring(1));

if (majorVersion >= 16) {
  console.log(`      ✓ Node.js ${nodeVersion} (OK)`);
} else {
  console.log(`      ✗ Node.js ${nodeVersion} (Requer v16+)`);
  allTestsPassed = false;
}
console.log();

// ============================================================================
// TESTE 2: Verificar arquivos VTK WASM
// ============================================================================

console.log('[2/5] Verificando arquivos VTK WASM...');

const requiredFiles = [
  'vtkWebAssembly.mjs',
  'vtkWebAssembly.wasm'
];

let vtkFilesOk = true;
for (const file of requiredFiles) {
  const filePath = resolve(__dirname, file);
  if (existsSync(filePath)) {
    console.log(`      ✓ ${file} encontrado`);
  } else {
    console.log(`      ✗ ${file} NÃO ENCONTRADO`);
    vtkFilesOk = false;
    allTestsPassed = false;
  }
}

if (vtkFilesOk) {
  console.log('      ✓ Todos os arquivos VTK WASM presentes');
}
console.log();

// ============================================================================
// TESTE 3: Testar importação do módulo VTK
// ============================================================================

console.log('[3/5] Testando importação do módulo VTK...');

let vtkModule = null;
try {
  const { vtk } = await import('./vtkWebAssembly.mjs');
  console.log('      ✓ Módulo vtkWebAssembly.mjs importado');

  console.log('      Inicializando VTK WASM (pode levar alguns segundos)...');
  vtkModule = await vtk();
  console.log('      ✓ VTK WASM inicializado com sucesso');
} catch (error) {
  console.log('      ✗ ERRO ao importar/inicializar VTK:');
  console.log(`      ${error.message}`);
  allTestsPassed = false;
}
console.log();

// ============================================================================
// TESTE 4: Verificar classes VTK disponíveis
// ============================================================================

console.log('[4/5] Verificando classes VTK disponíveis...');

if (vtkModule) {
  const requiredClasses = [
    'vtkSphereSource',
    'vtkPLYReader',
    'vtkPLYWriter',
    'vtkXMLPolyDataWriter',
    'vtkCleanPolyData',
    'vtkSmoothPolyDataFilter',
    'vtkPolyDataNormals',
    'vtkUnsignedCharArray',
    'vtkFloatArray'
  ];

  let classesOk = true;
  for (const className of requiredClasses) {
    if (vtkModule[className]) {
      console.log(`      ✓ ${className}`);
    } else {
      console.log(`      ✗ ${className} NÃO DISPONÍVEL`);
      classesOk = false;
      allTestsPassed = false;
    }
  }

  if (classesOk) {
    console.log('      ✓ Todas as classes VTK necessárias disponíveis');
  }
} else {
  console.log('      ✗ VTK não inicializado, não foi possível verificar classes');
  allTestsPassed = false;
}
console.log();

// ============================================================================
// TESTE 5: Teste funcional simples
// ============================================================================

console.log('[5/5] Executando teste funcional simples...');

if (vtkModule) {
  try {
    // Criar esfera simples
    const sphere = vtkModule.vtkSphereSource.New();
    sphere.SetRadius(1.0);
    sphere.SetThetaResolution(8);
    sphere.SetPhiResolution(8);
    sphere.Update();

    const polyData = sphere.GetOutput();
    const numPoints = polyData.GetNumberOfPoints();
    const numCells = polyData.GetNumberOfCells();

    if (numPoints > 0 && numCells > 0) {
      console.log(`      ✓ Esfera criada: ${numPoints} pontos, ${numCells} células`);

      // Testar aplicação de filtro
      const clean = vtkModule.vtkCleanPolyData.New();
      clean.SetInputData(polyData);
      clean.Update();
      const cleanedData = clean.GetOutput();

      console.log(`      ✓ Filtro aplicado: ${cleanedData.GetNumberOfPoints()} pontos`);

      // Testar filesystem virtual
      console.log('      Testando filesystem virtual...');
      vtkModule.FS.writeFile('/test.txt', 'VTK WASM funcionando!');
      const content = vtkModule.FS.readFile('/test.txt', { encoding: 'utf8' });

      if (content === 'VTK WASM funcionando!') {
        console.log('      ✓ Filesystem virtual funcionando');
      } else {
        console.log('      ✗ Problema com filesystem virtual');
        allTestsPassed = false;
      }

    } else {
      console.log('      ✗ Esfera criada mas sem geometria válida');
      allTestsPassed = false;
    }
  } catch (error) {
    console.log('      ✗ ERRO no teste funcional:');
    console.log(`      ${error.message}`);
    allTestsPassed = false;
  }
} else {
  console.log('      ✗ VTK não inicializado, não foi possível fazer teste funcional');
  allTestsPassed = false;
}
console.log();

// ============================================================================
// RESULTADO FINAL
// ============================================================================

console.log('='.repeat(70));
if (allTestsPassed) {
  console.log('✓ TODOS OS TESTES PASSARAM!');
  console.log();
  console.log('Seu ambiente está configurado corretamente.');
  console.log('Você pode rodar os scripts:');
  console.log('  - node vtk-pipeline-to-potree.mjs');
  console.log('  - node vtk-pipeline-with-colors.mjs');
} else {
  console.log('✗ ALGUNS TESTES FALHARAM');
  console.log();
  console.log('Por favor, verifique:');
  console.log('  1. Arquivos vtkWebAssembly.mjs e .wasm estão no diretório correto');
  console.log('  2. Node.js versão 16 ou superior está instalado');
  console.log('  3. Permissões de leitura nos arquivos WASM');
}
console.log('='.repeat(70));
console.log();

// Sair com código apropriado
process.exit(allTestsPassed ? 0 : 1);
