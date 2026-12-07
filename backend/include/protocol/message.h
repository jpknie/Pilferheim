#ifndef PILFERHEIM_MESSAGE_H
#define PILFERHEIM_MESSAGE_H

#include <stddef.h>

typedef enum {
    MESSAGE_OK,
    MESSAGE_INVALID_JSON,
    MESSAGE_INVALID_FORMAT,
    MESSAGE_UNKNOWN_TYPE,
    MESSAGE_INTERNAL_ERROR
} message_result_t;

/* The caller owns a non-null reply and releases it with free(). */
message_result_t message_handle(const char *data, size_t length, char **reply);

#endif
