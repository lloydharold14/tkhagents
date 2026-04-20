export interface DomainStructure {
  requiredFiles: string[];
  repositoryPattern: 'single-table-dynamodb' | 'multi-table' | 'sql';
  authGuard: string;
  errorHandling: string;
}

export const DOMAIN_STRUCTURE: DomainStructure = {
  requiredFiles: [
    '{name}.controller.ts',
    '{name}.service.ts',
    '{name}.repository.ts',
    '{name}.module.ts',
    '{name}.types.ts',
    'dto/create-{entity}.dto.ts',
    'dto/update-{entity}.dto.ts',
  ],
  repositoryPattern: 'single-table-dynamodb',
  authGuard: 'JwtAuthGuard',
  errorHandling: '@tkhtechinc/domain-errors',
};

export interface ControllerConventions {
  basePathPattern: string;
  apiVersion: string;
  authDecorator: string;
  swaggerTags: boolean;
}

export const CONTROLLER_CONVENTIONS: ControllerConventions = {
  basePathPattern: 'api/v1/{domain}',
  apiVersion: 'v1',
  authDecorator: '@UseGuards(JwtAuthGuard)',
  swaggerTags: true,
};

export interface ServiceConventions {
  errorType: 'DomainError' | 'HttpException';
  logging: boolean;
  transactionSupport: boolean;
}

export const SERVICE_CONVENTIONS: ServiceConventions = {
  errorType: 'DomainError',
  logging: true,
  transactionSupport: false,
};

export const NESTJS_IMPORTS = {
  controller: [
    "import { Controller, Get, Post, Put, Delete, Patch, Body, Param, Query, UseGuards } from '@nestjs/common';",
    "import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';",
  ],
  service: ["import { Injectable, Logger } from '@nestjs/common';"],
  module: ["import { Module } from '@nestjs/common';"],
  guard: ["import { JwtAuthGuard } from '@/domains/auth/guards/jwt-auth.guard';"],
  errors: ["import { DomainError } from '@tkhtechinc/domain-errors';"],
};
