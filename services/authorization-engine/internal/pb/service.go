package pb

import (
	"context"
	"encoding/json"

	"google.golang.org/grpc"
	"google.golang.org/grpc/encoding"
)

// ---------------------------------------------------------------------------
// JSON codec – allows the gRPC server to marshal/unmarshal our plain Go
// structs without requiring protoc-generated code.  Clients must request the
// "json" content-subtype (e.g. grpc.CallContentSubtype("json")).  grpcurl's
// plaintext mode also works.
// ---------------------------------------------------------------------------

func init() {
	encoding.RegisterCodec(JSONCodec{})
}

// JSONCodec implements grpc/encoding.Codec using encoding/json.
type JSONCodec struct{}

func (JSONCodec) Marshal(v interface{}) ([]byte, error)     { return json.Marshal(v) }
func (JSONCodec) Unmarshal(data []byte, v interface{}) error { return json.Unmarshal(data, v) }
func (JSONCodec) Name() string                              { return "json" }

// ---------------------------------------------------------------------------
// AuthorizationService
// ---------------------------------------------------------------------------

// AuthorizationServiceServer is the server-side interface for the
// authorization service.
type AuthorizationServiceServer interface {
	Check(ctx context.Context, req *CheckRequest) (*CheckResponse, error)
	BatchCheck(ctx context.Context, req *BatchCheckRequest) (*BatchCheckResponse, error)
}

// UnimplementedAuthorizationServiceServer may be embedded to provide forward
// compatibility when the service interface is extended.
type UnimplementedAuthorizationServiceServer struct{}

func (UnimplementedAuthorizationServiceServer) Check(context.Context, *CheckRequest) (*CheckResponse, error) {
	return nil, grpc.Errorf(12, "method Check not implemented") //nolint:staticcheck
}

func (UnimplementedAuthorizationServiceServer) BatchCheck(context.Context, *BatchCheckRequest) (*BatchCheckResponse, error) {
	return nil, grpc.Errorf(12, "method BatchCheck not implemented") //nolint:staticcheck
}

// handler wrappers ----------------------------------------------------------

func _AuthorizationService_Check_Handler(
	srv interface{}, ctx context.Context,
	dec func(interface{}) error,
	interceptor grpc.UnaryServerInterceptor,
) (interface{}, error) {
	in := new(CheckRequest)
	if err := dec(in); err != nil {
		return nil, err
	}
	if interceptor == nil {
		return srv.(AuthorizationServiceServer).Check(ctx, in)
	}
	info := &grpc.UnaryServerInfo{
		Server:     srv,
		FullMethod: "/authz.v1.AuthorizationService/Check",
	}
	handler := func(ctx context.Context, req interface{}) (interface{}, error) {
		return srv.(AuthorizationServiceServer).Check(ctx, req.(*CheckRequest))
	}
	return interceptor(ctx, in, info, handler)
}

func _AuthorizationService_BatchCheck_Handler(
	srv interface{}, ctx context.Context,
	dec func(interface{}) error,
	interceptor grpc.UnaryServerInterceptor,
) (interface{}, error) {
	in := new(BatchCheckRequest)
	if err := dec(in); err != nil {
		return nil, err
	}
	if interceptor == nil {
		return srv.(AuthorizationServiceServer).BatchCheck(ctx, in)
	}
	info := &grpc.UnaryServerInfo{
		Server:     srv,
		FullMethod: "/authz.v1.AuthorizationService/BatchCheck",
	}
	handler := func(ctx context.Context, req interface{}) (interface{}, error) {
		return srv.(AuthorizationServiceServer).BatchCheck(ctx, req.(*BatchCheckRequest))
	}
	return interceptor(ctx, in, info, handler)
}

// AuthorizationService_ServiceDesc is the grpc.ServiceDesc for the
// AuthorizationService.  It is used to register the server implementation.
var AuthorizationService_ServiceDesc = grpc.ServiceDesc{
	ServiceName: "authz.v1.AuthorizationService",
	HandlerType: (*AuthorizationServiceServer)(nil),
	Methods: []grpc.MethodDesc{
		{MethodName: "Check", Handler: _AuthorizationService_Check_Handler},
		{MethodName: "BatchCheck", Handler: _AuthorizationService_BatchCheck_Handler},
	},
	Streams:  []grpc.StreamDesc{},
	Metadata: "proto/authz/v1/authz.proto",
}

// RegisterAuthorizationServiceServer registers the implementation with the
// gRPC server.
func RegisterAuthorizationServiceServer(s *grpc.Server, srv AuthorizationServiceServer) {
	s.RegisterService(&AuthorizationService_ServiceDesc, srv)
}

// ---------------------------------------------------------------------------
// HealthService
// ---------------------------------------------------------------------------

// HealthServiceServer is the server-side interface for the health checking
// service.
type HealthServiceServer interface {
	Check(ctx context.Context, req *HealthCheckRequest) (*HealthCheckResponse, error)
}

// UnimplementedHealthServiceServer may be embedded to provide forward
// compatibility.
type UnimplementedHealthServiceServer struct{}

func (UnimplementedHealthServiceServer) Check(context.Context, *HealthCheckRequest) (*HealthCheckResponse, error) {
	return nil, grpc.Errorf(12, "method Check not implemented") //nolint:staticcheck
}

// handler wrapper -----------------------------------------------------------

func _HealthService_Check_Handler(
	srv interface{}, ctx context.Context,
	dec func(interface{}) error,
	interceptor grpc.UnaryServerInterceptor,
) (interface{}, error) {
	in := new(HealthCheckRequest)
	if err := dec(in); err != nil {
		return nil, err
	}
	if interceptor == nil {
		return srv.(HealthServiceServer).Check(ctx, in)
	}
	info := &grpc.UnaryServerInfo{
		Server:     srv,
		FullMethod: "/authz.v1.HealthService/Check",
	}
	handler := func(ctx context.Context, req interface{}) (interface{}, error) {
		return srv.(HealthServiceServer).Check(ctx, req.(*HealthCheckRequest))
	}
	return interceptor(ctx, in, info, handler)
}

// HealthService_ServiceDesc is the grpc.ServiceDesc for the HealthService.
var HealthService_ServiceDesc = grpc.ServiceDesc{
	ServiceName: "authz.v1.HealthService",
	HandlerType: (*HealthServiceServer)(nil),
	Methods: []grpc.MethodDesc{
		{MethodName: "Check", Handler: _HealthService_Check_Handler},
	},
	Streams:  []grpc.StreamDesc{},
	Metadata: "proto/authz/v1/authz.proto",
}

// RegisterHealthServiceServer registers the implementation with the gRPC
// server.
func RegisterHealthServiceServer(s *grpc.Server, srv HealthServiceServer) {
	s.RegisterService(&HealthService_ServiceDesc, srv)
}
