// Copyright 2025 Google LLC
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

import * as crypto from 'crypto';

/**
 * Utility for normalizing and formatting user data.
 * @see {@link https://developers.google.com/google-ads/api/docs/conversions/upload-clicks#javascript}
 */
export class UserDataFormatter {
  private static readonly FAMILY_NAME_SUFFIXES = [
    'iii',
    'jr.',
    'sr.',
    '2nd',
    '3rd',
    'cpa',
    'dds',
    'phd',
    'ii',
    'iv',
    'vi',
    'dc',
    'vm',
    'jd',
    'md',
    'v',
  ];
  formatEmailAddress(emailAddress: string): string {
    if (!emailAddress) {
      throw new Error('Email address is null or empty.');
    }
    const trimmedEmail = emailAddress.trim();
    if (trimmedEmail === '') {
      throw new Error('Email address is empty or blank.');
    }
    if (trimmedEmail.includes(' ')) {
      throw new Error('Email address contains intermediate whitespace.');
    }

    const emailParts = trimmedEmail.toLowerCase().split('@');
    if (emailParts.length !== 2) {
      throw new Error('Email is not of the form user@domain');
    }

    let username = emailParts[0];
    const domain = emailParts[1];

    if (!username) {
      throw new Error('Email address without the domain is empty');
    }
    if (!domain) {
      throw new Error('Domain of email address is empty');
    }

    if (domain === 'gmail.com' || domain === 'googlemail.com') {
      username = username.split('+')[0];
      username = username.replace(/\./g, '');
    }

    if (!username) {
      throw new Error(
        'Email address without the domain name is empty after normalization',
      );
    }

    return `${username}@${domain}`;
  }

  formatPhoneNumber(phoneNumber: string): string {
    if (!phoneNumber) {
      throw new Error('Phone number is null or empty.');
    }
    const trimmedPhone = phoneNumber.trim();
    if (trimmedPhone === '') {
      throw new Error('Phone number is empty or blank.');
    }

    const digitsOnly = trimmedPhone.replace(/\D/g, '');

    if (digitsOnly === '') {
      throw new Error('Phone number contains no digits.');
    }

    return `+${digitsOnly}`;
  }

  formatGivenName(givenName: string): string {
    if (!givenName) {
      throw new Error('Given name is null or empty.');
    }
    const trimmedGivenName = givenName.trim().toLowerCase();
    if (trimmedGivenName === '') {
      throw new Error('Given name is empty or blank.');
    }
    const withoutPrefix = trimmedGivenName
      .replace(/^(?:mr|mrs|ms|dr)\.(?:\s|$)/, '')
      .trim();
    if (withoutPrefix === '') {
      throw new Error('Given name consists solely of a prefix.');
    }
    return withoutPrefix;
  }

  formatFamilyName(familyName: string): string {
    if (!familyName) {
      throw new Error('Family name is null or empty.');
    }
    const trimmedFamilyName = familyName.trim().toLowerCase();
    if (trimmedFamilyName === '') {
      throw new Error('Family name is empty or blank.');
    }

    const withoutSuffix =
      this.stripTrailingFamilyNameSuffixes(trimmedFamilyName);

    if (withoutSuffix === '') {
      throw new Error('Family name consists solely of a suffix.');
    }
    return withoutSuffix;
  }

  /**
   * Strips all trailing family name suffixes in a single linear backward pass to avoid quadratic
   * regex scans and backtracking.
   */
  private stripTrailingFamilyNameSuffixes(familyName: string): string {
    let end = familyName.length;
    while (end > 0) {
      let suffixEnd = end;
      while (suffixEnd > 0 && /\s/.test(familyName[suffixEnd - 1])) {
        suffixEnd--;
      }
      const suffix = UserDataFormatter.FAMILY_NAME_SUFFIXES.find(s =>
        familyName.endsWith(s, suffixEnd),
      );
      if (!suffix) {
        break;
      }

      const suffixStart = suffixEnd - suffix.length;
      let sepStart = suffixStart;
      while (sepStart > 0 && /\s/.test(familyName[sepStart - 1])) {
        sepStart--;
      }

      if (sepStart > 0 && familyName[sepStart - 1] === ',') {
        end = sepStart - 1;
      } else if (sepStart < suffixStart) {
        end = sepStart;
      } else {
        break;
      }
    }
    return familyName.slice(0, end).trimEnd();
  }

  formatRegionCode(regionCode: string): string {
    if (!regionCode) {
      throw new Error('Region code is null or empty.');
    }
    const trimmedRegionCode = regionCode.trim().toUpperCase();
    if (trimmedRegionCode === '') {
      throw new Error('Region code is empty or blank.');
    }
    if (trimmedRegionCode.length !== 2) {
      throw new Error(
        `Region code length is ${trimmedRegionCode.length}. Length must be 2`,
      );
    }
    if (!/^[A-Z]+$/.test(trimmedRegionCode)) {
      throw new Error('Region code contains characters other than A-Z');
    }
    return trimmedRegionCode;
  }

  formatPostalCode(postalCode: string): string {
    if (!postalCode) {
      throw new Error('Postal code is null or empty.');
    }
    const trimmedPostalCode = postalCode.trim();
    if (trimmedPostalCode === '') {
      throw new Error('Postal code is empty or blank.');
    }
    return trimmedPostalCode;
  }

  private formatLocationString(value: string, label: string): string {
    if (!value) {
      throw new Error(`${label} is null or empty.`);
    }
    let formattedValue = value.trim().toLowerCase();
    formattedValue = formattedValue.replace(/[^\p{L}\p{N}\s]/gu, '');
    if (!formattedValue) {
      throw new Error(`${label} is blank or empty.`);
    }
    return formattedValue;
  }

  formatAddressLine(addressLine: string): string {
    return this.formatLocationString(addressLine, 'Address line');
  }

  formatCity(city: string): string {
    return this.formatLocationString(city, 'City');
  }

  formatAdministrativeArea(administrativeArea: string): string {
    return this.formatLocationString(administrativeArea, 'Administrative area');
  }

  hashString(s: string): Buffer {
    if (s === null || s === undefined) {
      throw new Error('String is null.');
    }
    if (s.trim() === '') {
      throw new Error('String is empty or blank.');
    }
    return crypto.createHash('sha256').update(s).digest();
  }

  hexEncode(bytes: Buffer): string {
    if (!bytes) {
      throw new Error('Byte array is null.');
    }
    if (bytes.length === 0) {
      throw new Error('Byte array is empty.');
    }
    return bytes.toString('hex');
  }

  base64Encode(bytes: Buffer): string {
    if (!bytes) {
      throw new Error('Byte array is null.');
    }
    if (bytes.length === 0) {
      throw new Error('Byte array is empty.');
    }
    return bytes.toString('base64');
  }

  processEmailAddress(email: string, encoding: Encoding): string {
    return this.hashAndEncode(this.formatEmailAddress(email), encoding);
  }

  processPhoneNumber(phoneNumber: string, encoding: Encoding): string {
    return this.hashAndEncode(this.formatPhoneNumber(phoneNumber), encoding);
  }

  processGivenName(givenName: string, encoding: Encoding): string {
    return this.hashAndEncode(this.formatGivenName(givenName), encoding);
  }

  processFamilyName(familyName: string, encoding: Encoding): string {
    return this.hashAndEncode(this.formatFamilyName(familyName), encoding);
  }

  processRegionCode(regionCode: string): string {
    return this.formatRegionCode(regionCode);
  }

  processPostalCode(postalCode: string): string {
    return this.formatPostalCode(postalCode);
  }

  processAddressLine(addressLine: string, encoding: Encoding): string {
    return this.hashAndEncode(this.formatAddressLine(addressLine), encoding);
  }

  processCity(city: string): string {
    return this.formatCity(city);
  }

  processAdministrativeArea(administrativeArea: string): string {
    return this.formatAdministrativeArea(administrativeArea);
  }

  private hashAndEncode(normalizedString: string, encoding: Encoding): string {
    const hashBytes = this.hashString(normalizedString);
    return this.encode(hashBytes, encoding);
  }

  private encode(bytes: Buffer, encoding: Encoding): string {
    if (encoding === 'hex') {
      return this.hexEncode(bytes);
    } else if (encoding === 'base64') {
      return this.base64Encode(bytes);
    } else {
      throw new Error(`Invalid encoding: ${encoding}`);
    }
  }
}

export enum Encoding {
  HEX = 'hex',
  BASE64 = 'base64',
}
