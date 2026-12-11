# PRD-013: Asset core data fields

- **Status:** Approved
- **Date:** 2026-12-11
- **Feature:** [FEAT-002](../features/FEAT-002-asset-registry.md)
- **Related:** [PRD-014](PRD-014-asset-statuses.md), [PRD-015](PRD-015-asset-category-management.md), [PRD-017](PRD-017-asset-number-generation.md), [PRD-020](PRD-020-asset-photo.md), [PRD-021](PRD-021-asset-location-requirement.md), [PRD-023](PRD-023-asset-registration-date.md)

## Context
The business requires each field asset to be registered with a defined set of data so its identity, condition, and position can be tracked over time. This decision fixes which data every asset record carries; the rules for individual fields live in their own PRDs.

## Options offered and your choice
Provided by the user in the business description; no options were offered.

## Decision
Every asset record contains the following data:
- **Asset number (رقم الأصل):** the unique identifier (rules in [PRD-017](PRD-017-asset-number-generation.md)).
- **Name (اسم الأصل):** required, not required to be unique.
- **Category (التصنيف):** required; every asset belongs to exactly one category (see [PRD-015](PRD-015-asset-category-management.md) and [PRD-016](PRD-016-asset-category-fields-and-uniqueness.md)).
- **Status (الحالة):** required; every asset has exactly one status (see [PRD-014](PRD-014-asset-statuses.md)).
- **Geographic location (الموقع الجغرافي):** required (see [PRD-021](PRD-021-asset-location-requirement.md)).
- **Photo (صورة الأصل):** required (see [PRD-020](PRD-020-asset-photo.md)).
- **Notes (الملاحظات):** optional, free text.
- **Registration date (تاريخ التسجيل):** set by the system (see [PRD-023](PRD-023-asset-registration-date.md)).

## Consequences
- An asset cannot be saved while any required field (name, category, status, location, photo) is missing.
- Notes may be empty.
- The exact storage type and size of each field are technical decisions recorded later (TDRs and database design).

## Acceptance criteria
- **Given** a System Admin, **When** they register an asset with all required fields filled and notes empty, **Then** the asset is saved with the provided values.
- **Given** a System Admin registering an asset, **When** any required field (name, category, status, location, or photo) is missing, **Then** the system rejects the save and identifies the missing field.
- **Given** a saved asset, **When** its record is viewed, **Then** it shows all eight data items above, with notes shown only if present.
