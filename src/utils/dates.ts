import { ExpirationProps } from '../helper/cookie/cookie.constant';

export function generateExpTime(exp: ExpirationProps) {
    const matches = exp.match(/^(\d+)([a-zA-Z]+)$/);
    if (!matches) {
        throw new Error('Invalid expiration format');
    }
    const value = parseInt(matches[1], 10);
    const unit = matches[2];
    let expirationTimeInMs: number;
    if (unit === 's') {
        expirationTimeInMs = value * 1000;
    } else if (unit === 'm') {
        expirationTimeInMs = value * 60 * 1000;
    } else if (unit === 'h') {
        expirationTimeInMs = value * 60 * 60 * 1000;
    } else if (unit === 'd') {
        expirationTimeInMs = value * 24 * 60 * 60 * 1000;
    } else {
        throw new Error('Unsupported expiration unit');
    }

    const expirationDate = new Date(Date.now() + expirationTimeInMs);
    return expirationDate;
}

export function generateMilliSeconds(exp: ExpirationProps) {
    const matches = exp.match(/^(\d+)([a-zA-Z]+)$/);
    if (!matches) {
        throw new Error('Invalid expiration format');
    }
    const value = parseInt(matches[1], 10);
    const unit = matches[2];
    let ms: number;
    if (unit === 's') {
        ms = 1000;
    } else if (unit === 'm') {
        ms = value * 60 * 1000;
    } else if (unit === 'h') {
        ms = value * 60 * 60 * 1000;
    } else if (unit === 'd') {
        ms = value * 24 * 60 * 60 * 1000;
    } else {
        throw new Error('Unsupported expiration unit');
    }

    return ms;
}




