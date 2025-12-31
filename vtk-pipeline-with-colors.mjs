#!/usr/bin/env node

/**
 * VTK WASM Pipeline - Exemplo com Cores Procedurais
 *
 * Este é um exemplo estendido que mostra como adicionar cores procedurais
 * à geometria gerada, útil para visualização e testes com Potree.
 */

import { vtk } from './vtkWebAssembly.mjs';
import { writeFileSync } from 'fs';

console.log('Inicializando VTK WASM...');
const vtkModule = await vtk();
console.log('✓ VTK WASM inicializado\n');

// ============================================================================
// GERAR ESFERA
// ============================================================================

console.log('Gerando esfera...');
const sphereSource = vtkModule.vtkSphereSource.New();
sphereSource.SetThetaResolution(64);
sphereSource.SetPhiResolution(64);
sphereSource.SetRadius(5.0);
sphereSource.Update();

let polyData = sphereSource.GetOutput();
const numPoints = polyData.GetNumberOfPoints();
console.log(`✓ Esfera gerada: ${numPoints} pontos\n`);

// ============================================================================
// ADICIONAR CORES PROCEDURAIS (GRADIENTE BASEADO EM ALTURA)
// ============================================================================

console.log('Adicionando cores procedurais...');

// Criar array de cores RGB
const colorArray = vtkModule.vtkUnsignedCharArray.New();
colorArray.SetName('RGB');
colorArray.SetNumberOfComponents(3);
colorArray.SetNumberOfTuples(numPoints);

// Calcular bounds para normalização
const bounds = polyData.GetBounds();
const zMin = bounds[4];
const zMax = bounds[5];
const zRange = zMax - zMin;

// Preencher cores com gradiente
for (let i = 0; i < numPoints; i++) {
  const point = [0, 0, 0];
  polyData.GetPoint(i, point);

  // Normalizar Z para 0-1
  const zNorm = (point[2] - zMin) / zRange;

  // Gradiente azul (baixo) -> verde -> vermelho (alto)
  let r, g, b;

  if (zNorm < 0.5) {
    // Azul para verde
    r = 0;
    g = Math.round(zNorm * 2 * 255);
    b = Math.round((1.0 - zNorm * 2) * 255);
  } else {
    // Verde para vermelho
    r = Math.round((zNorm - 0.5) * 2 * 255);
    g = Math.round((1.0 - (zNorm - 0.5) * 2) * 255);
    b = 0;
  }

  colorArray.SetTuple3(i, r, g, b);
}

// Adicionar cores ao PolyData
polyData.GetPointData().SetScalars(colorArray);
console.log('✓ Cores adicionadas (gradiente Z)\n');

// ============================================================================
// APLICAR FILTROS
// ============================================================================

console.log('Aplicando filtros...');

// Clean
const cleanFilter = vtkModule.vtkCleanPolyData.New();
cleanFilter.SetInputData(polyData);
cleanFilter.Update();
polyData = cleanFilter.GetOutput();
console.log('  → vtkCleanPolyData aplicado');

// Smooth
const smoothFilter = vtkModule.vtkSmoothPolyDataFilter.New();
smoothFilter.SetInputData(polyData);
smoothFilter.SetNumberOfIterations(30);
smoothFilter.SetRelaxationFactor(0.15);
smoothFilter.Update();
polyData = smoothFilter.GetOutput();
console.log('  → vtkSmoothPolyDataFilter aplicado');

// Normals
const normalsFilter = vtkModule.vtkPolyDataNormals.New();
normalsFilter.SetInputData(polyData);
normalsFilter.ComputePointNormalsOn();
normalsFilter.Update();
polyData = normalsFilter.GetOutput();
console.log('  → vtkPolyDataNormals aplicado');

console.log('✓ Pipeline de filtros concluído\n');

// ============================================================================
// EXTRAIR DADOS (VERSÃO SIMPLIFICADA)
// ============================================================================

console.log('Extraindo dados...');

function extractPolyData(polyData) {
  const numPts = polyData.GetNumberOfPoints();
  const points = polyData.GetPoints().GetData();
  const pointData = polyData.GetPointData();

  // Pontos
  const coords = new Float32Array(numPts * 3);
  for (let i = 0; i < numPts; i++) {
    const pt = [0, 0, 0];
    points.GetTuple(i, pt);
    coords[i * 3 + 0] = pt[0];
    coords[i * 3 + 1] = pt[1];
    coords[i * 3 + 2] = pt[2];
  }

  // Cores
  let colors = null;
  const colorsArray = pointData.GetArray('RGB');
  if (colorsArray) {
    colors = new Uint8Array(numPts * 3);
    for (let i = 0; i < numPts; i++) {
      const c = [0, 0, 0];
      colorsArray.GetTuple(i, c);
      colors[i * 3 + 0] = c[0];
      colors[i * 3 + 1] = c[1];
      colors[i * 3 + 2] = c[2];
    }
  }

  // Normais
  let normals = null;
  const normalsArray = pointData.GetNormals();
  if (normalsArray) {
    normals = new Float32Array(numPts * 3);
    for (let i = 0; i < numPts; i++) {
      const n = [0, 0, 0];
      normalsArray.GetTuple(i, n);
      normals[i * 3 + 0] = n[0];
      normals[i * 3 + 1] = n[1];
      normals[i * 3 + 2] = n[2];
    }
  }

  return { numPoints: numPts, coords, colors, normals };
}

const data = extractPolyData(polyData);
console.log(`✓ Dados extraídos: ${data.numPoints} pontos`);
console.log(`  - Coordenadas: ${data.coords.length / 3} pontos`);
console.log(`  - Cores: ${data.colors ? 'Sim' : 'Não'}`);
console.log(`  - Normais: ${data.normals ? 'Sim' : 'Não'}\n`);

// Mostrar alguns exemplos
console.log('Exemplo de dados extraídos:');
for (let i = 0; i < Math.min(5, data.numPoints); i++) {
  const x = data.coords[i * 3 + 0].toFixed(2);
  const y = data.coords[i * 3 + 1].toFixed(2);
  const z = data.coords[i * 3 + 2].toFixed(2);

  let colorStr = '';
  if (data.colors) {
    const r = data.colors[i * 3 + 0];
    const g = data.colors[i * 3 + 1];
    const b = data.colors[i * 3 + 2];
    colorStr = ` RGB(${r},${g},${b})`;
  }

  let normalStr = '';
  if (data.normals) {
    const nx = data.normals[i * 3 + 0].toFixed(2);
    const ny = data.normals[i * 3 + 1].toFixed(2);
    const nz = data.normals[i * 3 + 2].toFixed(2);
    normalStr = ` N[${nx},${ny},${nz}]`;
  }

  console.log(`  Ponto ${i}: [${x},${y},${z}]${colorStr}${normalStr}`);
}
console.log();

// ============================================================================
// SALVAR ARQUIVOS
// ============================================================================

console.log('Salvando arquivos...');

// VTP
const vtpWriter = vtkModule.vtkXMLPolyDataWriter.New();
vtpWriter.SetInputData(polyData);
vtpWriter.SetFileName('/colored-sphere.vtp');
vtpWriter.Write();
const vtpData = vtkModule.FS.readFile('/colored-sphere.vtp');
writeFileSync('colored-sphere.vtp', vtpData);
console.log(`✓ VTP salvo: colored-sphere.vtp (${vtpData.length} bytes)`);

// PLY
const plyWriter = vtkModule.vtkPLYWriter.New();
plyWriter.SetInputData(polyData);
plyWriter.SetFileName('/colored-sphere.ply');
plyWriter.SetFileTypeToASCII();
plyWriter.Write();
const plyData = vtkModule.FS.readFile('/colored-sphere.ply');
writeFileSync('colored-sphere.ply', plyData);
console.log(`✓ PLY salvo: colored-sphere.ply (${plyData.length} bytes)`);

console.log('\n✓ Pipeline concluído com sucesso!\n');
console.log('Os arquivos gerados incluem cores procedurais e podem ser:');
console.log('  - Visualizados em ParaView/Blender');
console.log('  - Convertidos para LAZ/LAS usando bibliotecas JavaScript');
console.log('  - Processados com PotreeConverter');
console.log('  - Usados como entrada para outros pipelines VTK WASM');
