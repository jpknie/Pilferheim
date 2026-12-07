#include <include/protocol/message.h>

#include <inttypes.h>
#include <jansson.h>
#include <stdio.h>
#include <string.h>

static int text_equals(const json_t *value, const char *expected)
{
    size_t length = strlen(expected);
    return json_is_string(value) && json_string_length(value) == length &&
           memcmp(json_string_value(value), expected, length) == 0;
}

static int is_nonempty_string(const json_t *value)
{
    return json_string_length(value) != 0;
}

static int is_safe_integer(const json_t *value)
{
    if (json_is_integer(value)) {
        json_int_t number = json_integer_value(value);
        return number >= -9007199254740991LL && number <= 9007199254740991LL;
    }
    if (!json_is_real(value)) {
        return 0;
    }
    double number = json_real_value(value);
    return number >= -9007199254740991.0 && number <= 9007199254740991.0 &&
           number == (json_int_t)number;
}

static message_result_t validate_command(const json_t *target, const json_t *action,
                                         const json_t *data)
{
    size_t data_fields = json_object_size(data);
    int valid;
    if (text_equals(target, "lobby") && text_equals(action, "join")) {
        valid = data_fields == 1 && is_nonempty_string(json_object_get(data, "name"));
    } else if ((text_equals(target, "lobby") && text_equals(action, "leave")) ||
               (text_equals(target, "turn") && text_equals(action, "end_turn"))) {
        valid = data_fields == 0;
    } else if (text_equals(target, "player") && text_equals(action, "move")) {
        valid = data_fields == 2 && is_safe_integer(json_object_get(data, "x")) &&
                is_safe_integer(json_object_get(data, "y"));
    } else if (text_equals(target, "player") && text_equals(action, "attack")) {
        valid = data_fields == 1 && is_safe_integer(json_object_get(data, "target_id"));
    } else {
        return MESSAGE_UNKNOWN_TYPE;
    }

    return valid ? MESSAGE_OK : MESSAGE_INVALID_FORMAT;
}

static char *build_unimplemented_reply(json_t *id, json_t *target, json_t *action)
{
    static uint64_t next_id;
    char message_id[32];
    snprintf(message_id, sizeof(message_id), "server-%" PRIu64, ++next_id);

    json_t *response = json_pack("{s:s,s:O,s:s,s:O,s:O,s:{s:s,s:s}}",
                                 "message_id", message_id, "reply_to", id,
                                 "type", "error", "target", target, "action", action,
                                 "data", "code", "not_implemented",
                                 "message", "This command is not implemented yet.");
    if (response == NULL) {
        return NULL;
    }

    char *text = json_dumps(response, JSON_COMPACT);
    json_decref(response);
    return text;
}

message_result_t message_handle(const char *data, size_t length, char **reply)
{
    *reply = NULL;
    json_error_t error;
    json_t *message = json_loadb(data, length, JSON_REJECT_DUPLICATES | JSON_DECODE_ANY, &error);
    if (message == NULL) {
        return json_error_code(&error) == json_error_out_of_memory
            ? MESSAGE_INTERNAL_ERROR : MESSAGE_INVALID_JSON;
    }

    json_t *id = json_object_get(message, "message_id");
    json_t *target = json_object_get(message, "target");
    json_t *action = json_object_get(message, "action");
    json_t *body = json_object_get(message, "data");
    message_result_t result = MESSAGE_INVALID_FORMAT;

    if (json_object_size(message) == 5 && is_nonempty_string(id) &&
        text_equals(json_object_get(message, "type"), "command") &&
        is_nonempty_string(target) && is_nonempty_string(action) && json_is_object(body)) {
        result = validate_command(target, action, body);
        if (result == MESSAGE_OK) {
            *reply = build_unimplemented_reply(id, target, action);
            if (*reply == NULL) {
                result = MESSAGE_INTERNAL_ERROR;
            }
        }
    }

    json_decref(message);
    return result;
}
